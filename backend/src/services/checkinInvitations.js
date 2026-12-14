export async function listCheckinInvitations(supabase, eventId) {
  const { data, error } = await supabase
    .from('invitations')
    .select(`
      id,
      token,
      statut,
      date_reponse,
      heure_arrivee,
      agent_checkin,
      invites ( prenom, nom, email, telephone, organisation, titre_poste, categorie )
    `)
    .eq('evenement_id', eventId)
    .order('created_at', { ascending: false })

  if (error) throw error
  return data || []
}
