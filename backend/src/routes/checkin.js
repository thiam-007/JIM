import { Router } from 'express'
import crypto from 'crypto'
import rateLimit from 'express-rate-limit'
import supabase from '../config/supabase.js'
import { authMiddleware, requireRoles } from '../middleware/auth.js'
import { recordAudit } from '../utils/audit.js'
import { isEventPast } from '../utils/eventAccess.js'
import { listCheckinInvitations } from '../services/checkinInvitations.js'

const router = Router()

const scanLimiter = rateLimit({
  windowMs: 60 * 1000,
  max: 120,
  standardHeaders: true,
  legacyHeaders: false,
  message: { error: 'Trop de scans, veuillez patienter une minute.' }
})

router.use(authMiddleware, requireRoles('super_admin', 'admin', 'accueil'))
router.use('/scan', scanLimiter)
router.use('/manual', scanLimiter)

/**
 * Helper: format a date as HH:MM in local time
 */
function formatTime(date) {
  return new Date(date).toLocaleTimeString('fr-FR', { hour: '2-digit', minute: '2-digit' })
}

/**
 * Core check-in logic shared by /scan and /manual/:id
 * @param {object} invitation - full invitation row including invites relation
 * @param {string} agent - agent name (optional)
 * @param {object} res - Express response
 */
async function performCheckin(invitation, agent, req, res) {
  const { statut, id: invitation_id } = invitation

  const { data: evenement, error: eventError } = await supabase
    .from('evenements')
    .select('id, titre, date_debut, date_fin')
    .eq('id', invitation.evenement_id)
    .maybeSingle()
  if (eventError) throw eventError
  if (isEventPast(evenement)) {
    await supabase.from('checkins').insert({ invitation_id, agent: agent || null, success: false, message: 'Événement terminé' })
    await recordAudit(req, { action: 'checkin_rejected', entityType: 'invitation', entityId: invitation_id, metadata: { reason: 'event_past', agent } })
    return res.status(410).json({ error: 'Cet événement est terminé. Il n’est plus possible d’émarger.', statut })
  }

  if (invitation.revoked_at || (invitation.expires_at && new Date(invitation.expires_at) <= new Date())) {
    await supabase.from('checkins').insert({ invitation_id, agent: agent || null, success: false, message: 'QR code expiré ou révoqué' })
    await recordAudit(req, { action: 'checkin_rejected', entityType: 'invitation', entityId: invitation_id, metadata: { reason: 'expired_or_revoked', agent } })
    return res.status(410).json({ error: 'QR code expiré ou révoqué', statut })
  }

  // Already checked in
  if (statut === 'present') {
    const time = invitation.heure_arrivee ? formatTime(invitation.heure_arrivee) : '?'
    await supabase.from('checkins').insert({ invitation_id, agent: agent || null, success: false, message: 'Invitation déjà utilisée' })
    await recordAudit(req, { action: 'checkin_rejected', entityType: 'invitation', entityId: invitation_id, metadata: { reason: 'already_used', agent } })
    return res.status(409).json({
      error: `Déjà scanné à ${time}`,
      statut: 'present',
      heure_arrivee: invitation.heure_arrivee
    })
  }

  // Declined
  if (statut === 'decline') {
    // Log the failed attempt
    await supabase.from('checkins').insert({
      invitation_id,
      agent: agent || null,
      success: false,
      message: 'Invité a décliné'
    })
    await recordAudit(req, { action: 'checkin_rejected', entityType: 'invitation', entityId: invitation_id, metadata: { reason: 'declined', agent } })
    return res.status(422).json({
      error: 'Invité a décliné',
      statut: 'decline'
    })
  }

  const now = new Date().toISOString()

  // Update invitation to 'present'
  const { data: updated, error: updateErr } = await supabase
    .from('invitations')
    .update({
      statut: 'present',
      heure_arrivee: now,
      agent_checkin: agent || null
    })
    .eq('id', invitation_id)
    .neq('statut', 'present')
    .select('id, statut, heure_arrivee, agent_checkin, invites(prenom, nom, organisation)')
    .maybeSingle()

  if (updateErr) throw updateErr
  if (!updated) {
    return res.status(409).json({ error: 'Cette invitation vient d\'être émargée par un autre agent', statut: 'present' })
  }

  // Log successful check-in
  await supabase.from('checkins').insert({
    invitation_id,
    agent: agent || null,
    success: true,
    message: 'Check-in réussi'
  })
  await recordAudit(req, { action: 'checkin_success', entityType: 'invitation', entityId: invitation_id, metadata: { agent } })

  return res.json({
    ok: true,
    statut: 'present',
    heure_arrivee: updated.heure_arrivee,
    agent_checkin: updated.agent_checkin,
    invite: updated.invites
  })
}

// ─── POST /api/checkin/scan — check in by QR token or guest name ──────────────
router.post('/scan', async (req, res, next) => {
  try {
    const { token, agent, evenement_id } = req.body

    if (!token) return res.status(400).json({ error: 'Token ou nom requis' })

    const cleanToken = token.trim()
    const uuidRegex = /^[0-9a-fA-F]{8}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-[0-9a-fA-F]{12}$/

    if (uuidRegex.test(cleanToken)) {
      // Recherche par token UUID — tokens toujours en lowercase dans la DB
      const { data: invitation, error } = await supabase
        .from('invitations')
        .select('id, token, statut, heure_arrivee, expires_at, revoked_at, evenement_id, invites(prenom, nom, email, telephone, organisation, titre_poste, categorie)')
        .eq('token', cleanToken.toLowerCase())
        .single()

      if (error || !invitation) {
        return res.status(404).json({ error: 'Invitation introuvable — QR code ou token invalide' })
      }

      // Validation de l'événement cible
      if (evenement_id && invitation.evenement_id !== evenement_id) {
        return res.status(400).json({ error: 'Cette invitation appartient à un autre événement' })
      }

      await performCheckin(invitation, agent, req, res)
    } else {
      // Recherche nominative (Nom ou Prénom) pour saisie manuelle
      if (!evenement_id) {
        return res.status(400).json({ error: 'L\'ID de l\'événement est requis pour la recherche par nom.' })
      }

      const searchTerms = cleanToken.toLowerCase().split(/\s+/).filter(Boolean)
      if (searchTerms.length === 0) {
        return res.status(400).json({ error: 'Recherche invalide' })
      }

      // Récupérer les invitations de l'événement spécifique UNIQUEMENT (sécurité)
      // Filtre client-side pour support recherche multi-mots
      const { data: invitations, error } = await supabase
        .from('invitations')
        .select('id, token, statut, heure_arrivee, expires_at, revoked_at, evenement_id, invites!inner(prenom, nom, email, telephone, organisation, titre_poste, categorie)')
        .eq('evenement_id', evenement_id)

      if (error || !invitations) {
        console.error('Erreur Supabase recherche nom:', error)
        return res.status(500).json({ error: 'Erreur lors de la récupération des invitations' })
      }

      // Sécurité: vérifier que chaque invitation appartient bien à cet événement
      if (invitations.some(inv => inv.evenement_id !== evenement_id)) {
        return res.status(500).json({ error: 'Erreur de validation événement' })
      }

      // Filtrer en mémoire pour supporter "Prénom Nom" ou recherche partielle multi-mots
      const matched = invitations.filter((inv) => {
        const prenom = (inv.invites?.prenom || '').toLowerCase()
        const nom = (inv.invites?.nom || '').toLowerCase()
        const email = (inv.invites?.email || '').toLowerCase()
        const telephone = (inv.invites?.telephone || '').toLowerCase()
        const organisation = (inv.invites?.organisation || '').toLowerCase()
        const fullName = `${prenom} ${nom}`
        return searchTerms.every(term => prenom.includes(term) || nom.includes(term) || fullName.includes(term) || email.includes(term) || telephone.includes(term) || organisation.includes(term))
      })

      if (matched.length === 0) {
        return res.status(404).json({ error: 'Aucun invité trouvé avec ce nom pour cet événement' })
      }

      if (matched.length > 1) {
        return res.status(300).json({
          error: 'Plusieurs correspondances trouvées',
          matches: matched.map(m => ({
            id: m.id,
            token: m.token,
            prenom: m.invites?.prenom,
            nom: m.invites?.nom,
            email: m.invites?.email,
            telephone: m.invites?.telephone,
            organisation: m.invites?.organisation,
            titre_poste: m.invites?.titre_poste,
            categorie: m.invites?.categorie
          }))
        })
      }

      await performCheckin(matched[0], agent, req, res)
    }
  } catch (err) {
    next(err)
  }
})

// ─── POST /api/checkin/manual/:invitation_id — check in by ID ─────────────────
router.post('/manual/:invitation_id', async (req, res, next) => {
  try {
    const { invitation_id } = req.params
    const { agent } = req.body

    const { data: invitation, error } = await supabase
      .from('invitations')
      .select('id, token, statut, heure_arrivee, expires_at, revoked_at, evenement_id, invites(prenom, nom, organisation)')
      .eq('id', invitation_id)
      .single()

    if (error || !invitation) {
      return res.status(404).json({ error: 'Invitation introuvable' })
    }

    await performCheckin(invitation, agent, req, res)
  } catch (err) {
    next(err)
  }
})

// ─── GET /api/checkin/:evenement_id/invitations — invitations for one event ───
router.get('/:evenement_id/invitations', async (req, res, next) => {
  try {
    const invitations = await listCheckinInvitations(supabase, req.params.evenement_id)
    res.json(invitations)
  } catch (err) {
    next(err)
  }
})

// ─── GET /api/checkin/:evenement_id/log — recent check-ins for an event ───────
router.get('/:evenement_id/log', async (req, res, next) => {
  try {
    const { evenement_id } = req.params
    const limit = Math.min(parseInt(req.query.limit) || 50, 200)

    // Join checkins → invitations → invites, filtered by event
    const { data, error } = await supabase
      .from('checkins')
      .select(`
        id,
        scanned_at,
        agent,
        success,
        message,
        device_info,
        invitations (
          id,
          token,
          statut,
          heure_arrivee,
          evenement_id,
          invites ( prenom, nom, email, organisation, titre_poste, categorie )
        )
      `)
      .eq('invitations.evenement_id', evenement_id)
      .order('scanned_at', { ascending: false })
      .limit(limit)

    if (error) throw error

    // Filter out any rows where the join didn't match the event
    const filtered = (data || []).filter(
      (row) => row.invitations && row.invitations.evenement_id === evenement_id
    )

    res.json(filtered)
  } catch (err) {
    next(err)
  }
})

// ─── POST /api/checkin/register-onsite — Register and check in a guest on-site ─────────────────────
router.post('/register-onsite', async (req, res, next) => {
  try {
    const { prenom, nom, organisation, titre_poste, email, evenement_id, agent } = req.body

    if (!evenement_id) return res.status(400).json({ error: 'ID de l\'événement requis' })
    if (!prenom || !nom) return res.status(400).json({ error: 'Prénom et nom requis' })

    const { data: evenement, error: eventError } = await supabase
      .from('evenements')
      .select('id, date_debut, date_fin')
      .eq('id', evenement_id)
      .maybeSingle()
    if (eventError) throw eventError
    if (!evenement) return res.status(404).json({ error: 'Événement introuvable' })
    if (isEventPast(evenement)) {
      return res.status(410).json({ error: 'Cet événement est terminé. Il n’est plus possible d’émarger.' })
    }

    let inviteId = null
    let inviteData = null

    // 1. Recherche par email pour éviter les doublons si l'email est fourni
    if (email && email.trim()) {
      const { data: existingInvite } = await supabase
        .from('invites')
        .select('*')
        .eq('email', email.trim().toLowerCase())
        .maybeSingle()

      if (existingInvite) {
        inviteId = existingInvite.id
        inviteData = existingInvite
      }
    }

    // 2. Créer le contact s'il n'existe pas
    if (!inviteId) {
      const { data: newInvite, error: inviteErr } = await supabase
        .from('invites')
        .insert({
          prenom: prenom.trim(),
          nom: nom.trim(),
          organisation: organisation ? organisation.trim() : null,
          titre_poste: titre_poste ? titre_poste.trim() : null,
          email: email ? email.trim().toLowerCase() : null
        })
        .select()
        .single()

      if (inviteErr) throw inviteErr
      inviteId = newInvite.id
      inviteData = newInvite
    }

    // 3. Créer ou récupérer l'invitation pour cet événement
    let invitation = null
    const { data: existingInvitation } = await supabase
      .from('invitations')
      .select('id, token, statut, heure_arrivee, invites(prenom, nom, organisation, titre_poste)')
      .eq('evenement_id', evenement_id)
      .eq('invite_id', inviteId)
      .maybeSingle()

    if (existingInvitation) {
      invitation = existingInvitation
    } else {
      const token = crypto.randomUUID()
      const { data: newInvitation, error: inviteErr } = await supabase
        .from('invitations')
        .insert({
          evenement_id,
          invite_id: inviteId,
          token,
          statut: 'present', // émargement direct
          heure_arrivee: new Date().toISOString(),
          agent_checkin: agent || null
        })
        .select('id, token, statut, heure_arrivee, invites(prenom, nom, organisation, titre_poste)')
        .single()

      if (inviteErr) throw inviteErr
      invitation = newInvitation
    }

    // 4. Si l'invitation existait déjà mais n'était pas présente, on l'émarge
    if (invitation.statut !== 'present') {
      const { data: updated, error: checkinErr } = await supabase
        .from('invitations')
        .update({
          statut: 'present',
          heure_arrivee: new Date().toISOString(),
          agent_checkin: agent || null
        })
        .eq('id', invitation.id)
        .select('id, token, statut, heure_arrivee, invites(prenom, nom, organisation, titre_poste)')
        .single()

      if (checkinErr) throw checkinErr
      invitation = updated
    }

    // 5. Créer l'historique d'émargement (checkins log)
    const { data: checkinLog, error: logErr } = await supabase
      .from('checkins')
      .insert({
        invitation_id: invitation.id,
        scanned_at: new Date().toISOString(),
        agent: agent || null,
        success: true
      })
      .select()
      .single()

    if (logErr) throw logErr

    res.status(201).json({
      ok: true,
      statut: 'present',
      heure_arrivee: invitation.heure_arrivee,
      invite: inviteData || invitation.invites,
      id: invitation.id
    })
  } catch (err) {
    next(err)
  }
})

export default router
