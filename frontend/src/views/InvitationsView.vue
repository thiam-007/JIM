<template>
  <div class="inv-shell">

    <!-- ─── En-tête événement ─── -->
    <div class="form-card">
      <div class="fh fh-a">
        <div class="fh-icon"><AppIcon name="mail" :size="24" /></div>
        <div v-if="evenement">
          <div class="fh-title">{{ evenement.titre }}</div>
          <div class="fh-sub">
            <span v-if="evenement.date_debut">{{ formatDate(evenement.date_debut) }} · </span>
            <span v-if="evenement.lieu">{{ evenement.lieu }}</span>
          </div>
        </div>
        <div v-else>
          <div class="fh-title">Invitations</div>
          <div class="fh-sub">Gestion des invitations pour cet événement</div>
        </div>
      </div>

      <!-- Stats bar -->
      <div class="inv-stats-bar fb" v-if="!loading">
        <div class="inv-stat">
          <span class="inv-stat-num">{{ stats.total }}</span>
          <span class="inv-stat-label">Total</span>
        </div>
        <div class="inv-stat green">
          <span class="inv-stat-num">{{ stats.inscrits }}</span>
          <span class="inv-stat-label">Inscrits ({{ pct(stats.inscrits) }}%)</span>
        </div>
        <div class="inv-stat blue">
          <span class="inv-stat-num">{{ stats.envoyes }}</span>
          <span class="inv-stat-label">Envoyés ({{ pct(stats.envoyes) }}%)</span>
        </div>
        <div class="inv-stat red">
          <span class="inv-stat-num">{{ stats.declines }}</span>
          <span class="inv-stat-label">Déclinés ({{ pct(stats.declines) }}%)</span>
        </div>
        <div class="inv-stat blue">
          <span class="inv-stat-num">{{ stats.presents }}</span>
          <span class="inv-stat-label">Présents ({{ pct(stats.presents) }}%)</span>
        </div>
        <div class="inv-stat amber">
          <span class="inv-stat-num">{{ responseStats.responseRate }}%</span>
          <span class="inv-stat-label">Taux de réponse</span>
        </div>
        <div class="inv-stat red">
          <span class="inv-stat-num">{{ responseStats.noShows }}</span>
          <span class="inv-stat-label">Absents après l’événement</span>
        </div>
        <div class="inv-stat">
          <span class="inv-stat-num">{{ responseStats.averageDays }} j</span>
          <span class="inv-stat-label">Délai moyen</span>
        </div>
      </div>

      <div v-if="invitationRequestsLoading" class="inv-requests-status fb" role="status">
        Chargement des statistiques des demandes d’invitation…
      </div>
      <div v-else-if="invitationRequestsError" class="inv-requests-error fb" role="alert">
        <span>Impossible de charger les statistiques des demandes : {{ invitationRequestsError }}</span>
        <button type="button" @click="loadInvitationRequests">Réessayer</button>
      </div>
      <div v-else class="inv-requests-stats fb" aria-label="Statistiques des demandes d’invitation">
        <strong>Demandes d’invitation</strong>
        <div class="inv-request-stat"><b>{{ requestStats.total }}</b><span>Total</span></div>
        <div class="inv-request-stat"><b>{{ requestStats.pending }}</b><span>En attente</span></div>
        <div class="inv-request-stat"><b>{{ requestStats.processing }}</b><span>En traitement</span></div>
        <div class="inv-request-stat"><b>{{ requestStats.approved }}</b><span>Approuvées</span></div>
        <div class="inv-request-stat"><b>{{ requestStats.rejected }}</b><span>Refusées</span></div>
      </div>

      <!-- Statistiques des profils -->
      <div class="form-card profile-stats-card" v-if="!loading && stats.presents > 0" style="margin-bottom: 20px; box-shadow: 0 10px 30px rgba(132,89,54,0.06); border: 1.5px solid rgba(132,89,54,0.1);">
        <div class="fh fh-a" style="padding: 16px 24px; border-bottom: 1px solid rgba(132,89,54,0.08);">
          <div class="fh-icon" style="color: #fff;"><AppIcon name="bar-chart" :size="18" /></div>
          <div>
            <div class="fh-title" style="font-size: 1rem; color: #fff;">Profil des participants présents</div>
            <div class="fh-sub" style="font-size: 0.76rem; color: rgba(255,255,255,0.85);">Répartition des présents par organisation et fonction</div>
          </div>
        </div>
        <div class="fb" style="display: grid; grid-template-columns: 1fr 1fr; gap: 24px; padding: 20px 24px;">
          <!-- Col 1: Organisations -->
          <div>
            <h4 style="margin: 0 0 12px; font-size: 0.82rem; text-transform: uppercase; color: var(--brun); letter-spacing: 0.5px; border-left: 3px solid var(--brun); padding-left: 8px;">Organisations</h4>
            <div v-if="profileStats.topOrgs.length" style="display: flex; flex-direction: column; gap: 10px;">
              <div v-for="org in profileStats.topOrgs" :key="org.name" style="font-size: 0.85rem;">
                <div style="display: flex; justify-content: space-between; margin-bottom: 3px; font-weight: 600;">
                  <span style="color: var(--noir); overflow: hidden; text-overflow: ellipsis; white-space: nowrap; max-width: 80%;">{{ org.name }}</span>
                  <span style="color: var(--rouge);">{{ org.count }}</span>
                </div>
                <div style="height: 6px; background: rgba(132,89,54,0.08); border-radius: 3px; overflow: hidden;">
                  <div style="height: 100%; background: var(--brun); border-radius: 3px;" :style="`width: ${Math.round((org.count / stats.presents) * 100)}%`"></div>
                </div>
              </div>
            </div>
            <p v-else style="font-size: 0.85rem; color: #888; font-style: italic;">Aucune donnée disponible</p>
          </div>
          <!-- Col 2: Fonctions -->
          <div>
            <h4 style="margin: 0 0 12px; font-size: 0.82rem; text-transform: uppercase; color: var(--brun); letter-spacing: 0.5px; border-left: 3px solid var(--or); padding-left: 8px;">Fonctions / Postes</h4>
            <div v-if="profileStats.topJobs.length" style="display: flex; flex-direction: column; gap: 10px;">
              <div v-for="job in profileStats.topJobs" :key="job.name" style="font-size: 0.85rem;">
                <div style="display: flex; justify-content: space-between; margin-bottom: 3px; font-weight: 600;">
                  <span style="color: var(--noir); overflow: hidden; text-overflow: ellipsis; white-space: nowrap; max-width: 80%;">{{ job.name }}</span>
                  <span style="color: var(--rouge);">{{ job.count }}</span>
                </div>
                <div style="height: 6px; background: rgba(132,89,54,0.08); border-radius: 3px; overflow: hidden;">
                  <div style="height: 100%; background: var(--or); border-radius: 3px;" :style="`width: ${Math.round((job.count / stats.presents) * 100)}%`"></div>
                </div>
              </div>
            </div>
            <p v-else style="font-size: 0.85rem; color: #888; font-style: italic;">Aucune donnée disponible</p>
          </div>
        </div>
      </div>

      <!-- Actions toolbar -->
      <div class="inv-toolbar fb">
        <div class="inv-search-wrap">
          <AppIcon name="search" :size="16" class="inv-search-icon" />
          <input
            type="text"
            v-model="search"
            placeholder="Filtrer par nom, email…"
            class="inv-search-input"
          />
        </div>
        <div class="inv-actions">
          <RouterLink
            :to="`/invitations/${eventId}/demandes`"
            class="inv-icon-action inv-requests-link"
            title="Consulter les demandes reçues"
            aria-label="Demandes reçues"
          >
            <AppIcon name="mail" :size="16" />
            <span class="compact-action-label">Demandes reçues</span>
          </RouterLink>
          <RouterLink
            :to="`/checkin/${eventId}`"
            class="btn-scan inv-icon-action inv-icon-action-blue"
            title="Lancer le scanner"
            aria-label="Lancer le scanner"
          >
            <AppIcon name="scan" :size="16" />
            <span class="compact-action-label">Lancer le scanner</span>
          </RouterLink>
          <button class="btn-send" title="Envoyer les invitations en attente" aria-label="Envoyer les invitations en attente" @click="sendPending" :disabled="sending || pendingCount === 0">
            <AppIcon :name="sending ? 'loader' : 'send'" :size="15" />
            Envoyer ({{ pendingCount }})
          </button>
          <button class="btn-send btn-reminder" title="Relancer les invités sans réponse" aria-label="Relancer les invités sans réponse" @click="sendReminders" :disabled="sending || reminderCount === 0">
            <AppIcon :name="sending ? 'loader' : 'refresh-cw'" :size="15" />
            Relancer ({{ reminderCount }})
          </button>
          <button class="btn-send btn-reminder" title="Rappeler les participants ayant confirmé leur présence" aria-label="Rappeler les participants confirmés" @click="confirmAttendanceReminders" :disabled="sending || attendanceReminderCount === 0">
            <AppIcon :name="sending ? 'loader' : 'check-circle'" :size="15" />
            Rappeler les confirmés ({{ attendanceReminderCount }})
          </button>
          <button class="inv-icon-action inv-report-action" type="button" @click="exportInvitationsExcel" :disabled="exportingExcel || api.invitations.length === 0" title="Télécharger toutes les personnes invitées, tous statuts confondus" aria-label="Exporter la liste complète des invités">
            <AppIcon :name="exportingExcel ? 'loader' : 'download'" :size="16" :class="{ spin: exportingExcel }" />
            <span class="compact-action-label">{{ exportingExcel ? 'Exportation…' : 'Exporter Excel' }}</span>
          </button>
          <button class="inv-icon-action inv-report-action" type="button" @click="printEventReport" :disabled="invitationRequestsLoading || !!invitationRequestsError" title="Exporter le rapport PDF de l’événement" aria-label="Exporter le rapport PDF de l’événement">
            <AppIcon name="file-text" :size="16" />
            <span class="compact-action-label">Rapport PDF</span>
          </button>
          <button class="btn-create" @click="openAddInvites">
            <AppIcon name="plus" :size="15" /> Ajouter des invités
          </button>
        </div>
        <div class="inv-filter-wrap">
          <select v-model="filterStatut" class="inv-filter-select">
            <option value="">Tous les statuts</option>
            <option value="pas_de_reaction">Pas de réaction</option>
            <option value="envoye">Envoyés</option>
            <option value="inscrit">Inscrits</option>
            <option value="liste_attente">Liste d’attente</option>
            <option value="decline">Déclinés</option>
            <option value="present">Présents</option>
          </select>
        </div>
      </div>
    </div>

    <!-- ─── Chargement ─── -->
    <div v-if="loading" class="inv-loading">
      <AppIcon name="loader" :size="32" />
      <span>Chargement des invitations…</span>
    </div>

    <!-- ─── Table invitations ─── -->
    <div v-else class="form-card">
      <div class="inv-table-wrap">
        <table class="inv-table" v-if="filteredInvitations.length > 0">
          <thead>
            <tr>
              <th>Invité</th>
              <th>Email</th>
              <th>Statut</th>
              <th>Date d'envoi</th>
              <th>Date de réponse</th>
              <th class="col-actions">Actions</th>
            </tr>
          </thead>
          <tbody>
            <tr
              v-for="inv in filteredInvitations"
              :key="inv.id"
              class="inv-row"
              @click="openDetail(inv)"
            >
              <td class="inv-name-cell">
                <div class="inv-avatar">{{ initials(inv.invites) }}</div>
                <div>
                  <div class="inv-fullname">{{ inv.invites?.prenom }} {{ inv.invites?.nom }}</div>
                  <div v-if="inv.invites?.organisation" class="inv-org">{{ inv.invites.organisation }}</div>
                </div>
              </td>
              <td>
                <a v-if="inv.invites?.email" :href="`mailto:${inv.invites.email}`" class="inv-email" @click.stop>
                  {{ inv.invites.email }}
                </a>
                <span v-else class="inv-empty">—</span>
              </td>
              <td>
                <span class="statut-badge" :class="statutClass(inv.statut)">
                  {{ statutLabel(inv.statut) }}
                </span>
              </td>
              <td class="inv-date">{{ inv.date_envoi ? formatShortDate(inv.date_envoi) : '—' }}</td>
              <td class="inv-date">{{ inv.date_reponse ? formatShortDate(inv.date_reponse) : '—' }}</td>
              <td class="col-actions" @click.stop>
                <a
                  v-if="inv.token && !inv.revoked_at"
                  :href="`${apiUrl}/api/invitations/qr/${inv.token}`"
                  target="_blank"
                  class="row-btn-qr"
                  title="Télécharger QR code"
                >
                  <AppIcon name="qr-code" :size="15" />
                </a>
                <button v-if="inv.token" class="row-btn-qr" type="button" title="Réémettre le QR code" @click="reissueQr(inv)">
                  <AppIcon name="refresh-cw" :size="15" />
                </button>
                <button v-if="inv.token && !inv.revoked_at" class="row-btn-delete" type="button" title="Révoquer le QR code" @click="revokeQr(inv)">
                  <AppIcon name="lock" :size="15" />
                </button>
                <select
                  class="row-statut-select"
                  :value="inv.statut"
                  @change="updateStatut(inv, $event.target.value)"
                  title="Changer le statut"
                >
                  <option value="pas_de_reaction">Pas de réaction</option>
                  <option value="envoye">Envoyé</option>
                  <option value="inscrit">Inscrit</option>
                  <option value="liste_attente">Liste d’attente</option>
                  <option value="decline">Décliné</option>
                  <option value="present">Présent</option>
                </select>
                <button class="row-btn-delete" @click="confirmDelete(inv)" title="Supprimer">
                  <AppIcon name="trash" :size="15" />
                </button>
              </td>
            </tr>
          </tbody>
        </table>

        <!-- État vide -->
        <div v-else class="inv-empty-state">
          <div class="inv-empty-icon"><AppIcon name="mail" :size="40" /></div>
          <p v-if="search || filterStatut">Aucune invitation ne correspond aux filtres actifs.</p>
          <p v-else>Aucune invitation pour cet événement. Ajoutez des invités !</p>
          <button class="btn-create" @click="openAddInvites">
            <AppIcon name="plus" :size="16" /> Ajouter des invités
          </button>
        </div>
      </div>
    </div>

    <!-- ─── Modal Ajouter des invités ─── -->
    <Teleport to="body">
      <div v-if="showAddModal" class="modal-backdrop" @click.self="showAddModal = false">
        <div class="modal-box-lg form-card">
          <div class="fh fh-a">
            <div class="fh-icon"><AppIcon name="user-plus" :size="22" /></div>
            <div class="fh-title">Ajouter des invités</div>
            <div class="fh-sub">Sélectionnez les contacts à inviter</div>
          </div>
          <div class="fb">
            <div class="modal-search-wrap">
              <AppIcon name="search" :size="16" class="inv-search-icon" />
              <input
                type="text"
                v-model="modalSearch"
                placeholder="Rechercher un contact…"
                class="inv-search-input"
              />
            </div>

            <div class="modal-select-actions" style="display: flex; gap: 8px; flex-wrap: wrap; align-items: center; width: 100%;">
              <button class="btn-select-all" @click="selectAll">Tout sélectionner ({{ selectableContacts.length }})</button>
              <button class="btn-select-all" @click="selectedIds.clear()">Tout désélectionner</button>
              <select v-model="selectedGroup" class="inv-filter-select" aria-label="Filtrer par groupe">
                <option value="">Tous les contacts</option>
                <option v-for="group in availableContactGroups" :key="group" :value="group">{{ group }}</option>
              </select>
              <label class="btn-select-all" title="Importer un fichier Excel ou CSV" style="background: rgba(132,89,54,0.08); color: var(--brun); display: inline-flex; align-items: center; gap: 6px; border-radius: 999px; cursor: pointer; font-size: 12px; padding: 6px 14px; font-weight: 700;">
                <AppIcon name="upload" :size="12" /> Importer Excel / CSV
                <input type="file" accept=".xlsx, .xls, .csv" @change="importExcelOrCSV" style="display:none" ref="fileInput" />
              </label>
              <button class="btn-select-all" @click="syncNewsletterSubscribers" :disabled="syncing" style="background: rgba(132,89,54,0.08); color: var(--brun); display: inline-flex; align-items: center; gap: 6px; border-radius: 999px;">
                <AppIcon :name="syncing ? 'loader' : 'mail'" :size="12" :class="{ spin: syncing }" />
                {{ syncing ? 'Importation…' : 'Importer les abonnés' }}
              </button>
              <span class="selection-count" style="margin-left: auto;">{{ selectedIds.size }} sélectionné(s)</span>
            </div>
            <p class="group-filter-hint">Choisissez un groupe pour limiter la liste, ou importez un fichier pour utiliser une liste ponctuelle.</p>

            <div v-if="pendingImportRecords" style="margin-top: 12px; padding: 10px 14px; border-radius: 10px; background: rgba(249,178,51,0.12); color: var(--brun); font-size: 0.85rem;">
              Liste temporaire : {{ pendingImportRecords.length }} destinataire(s) du fichier.
              Ils ne seront ajoutés aux contacts qu’au moment de l’envoi.
              <button type="button" class="btn-select-all" style="margin-left: 8px;" @click="clearPendingImport">Annuler l’import</button>
              <button
                v-if="existingNameChanges.length"
                type="button"
                class="btn-select-all"
                style="margin-left: 8px;"
                :disabled="updatingNames"
                @click="updateImportedNames"
              >
                {{ updatingNames ? 'Correction des noms…' : `Corriger les noms de ${existingNameChanges.length} contact(s) existant(s), sans renvoyer` }}
              </button>
            </div>

            <div class="contacts-list" v-if="filteredContacts.length">
              <label
                v-for="contact in filteredContacts"
                :key="contact.id"
                class="contact-item"
                :class="{ selected: selectedIds.has(contact.id), already: alreadyInvited.has(contact.id) }"
              >
                <input
                  type="checkbox"
                  :checked="selectedIds.has(contact.id)"
                  :disabled="alreadyInvited.has(contact.id)"
                  @change="toggleContact(contact.id)"
                />
                <div class="inv-avatar sm">{{ initials(contact) }}</div>
                <div class="contact-info">
                  <div class="contact-name">{{ contact.prenom }} {{ contact.nom }}</div>
                  <div class="contact-meta">{{ [contact.organisation, contact.email].filter(Boolean).join(' · ') }}</div>
                </div>
                <span v-if="alreadyInvited.has(contact.id)" class="already-label">Déjà invité</span>
              </label>
            </div>
            <div v-else class="contacts-empty">Aucun contact trouvé</div>

            <div v-if="addError" class="form-error-msg">
              <AppIcon name="alert-triangle" :size="15" /> {{ addError }}
            </div>

            <div class="modal-actions">
              <button class="btn-cancel" @click="showAddModal = false">Annuler</button>
              <button class="bsub bsub-a modal-submit" @click="addInvitations" :disabled="adding || selectedIds.size === 0">
                <AppIcon :name="adding ? 'loader' : (pendingImportRecords ? 'send' : 'plus')" :size="16" />
                {{ adding ? (pendingImportRecords ? 'Envoi en cours…' : 'Ajout en cours…') : (pendingImportRecords ? `Envoyer ${selectedIds.size} invitation(s)` : `Inviter ${selectedIds.size > 0 ? selectedIds.size : ''} contact(s)`) }}
              </button>
            </div>
          </div>
        </div>
      </div>
    </Teleport>

    <!-- ─── Modal Détail invitation ─── -->
    <Teleport to="body">
      <div v-if="showDetail" class="modal-backdrop" @click.self="showDetail = false">
        <div class="modal-box form-card" v-if="detailInv">
          <div class="fh fh-a">
            <div class="fh-icon"><AppIcon name="user" :size="22" /></div>
            <div class="fh-title">{{ detailInv.invites?.prenom }} {{ detailInv.invites?.nom }}</div>
            <div class="fh-sub" v-if="detailInv.invites?.organisation">{{ detailInv.invites.organisation }}</div>
          </div>
          <div class="fb">
            <div class="detail-grid">
              <div class="detail-item">
                <span class="detail-label">Statut</span>
                <span class="statut-badge" :class="statutClass(detailInv.statut)">{{ statutLabel(detailInv.statut) }}</span>
              </div>
              <div class="detail-item" v-if="detailInv.invites?.email">
                <span class="detail-label">Email</span>
                <a :href="`mailto:${detailInv.invites.email}`" class="inv-email">{{ detailInv.invites.email }}</a>
              </div>
              <div class="detail-item" v-if="detailInv.invites?.telephone">
                <span class="detail-label">Téléphone</span>
                <span>{{ detailInv.invites.telephone }}</span>
              </div>
              <div class="detail-item" v-if="detailInv.date_envoi">
                <span class="detail-label">Date d'envoi</span>
                <span>{{ formatDate(detailInv.date_envoi) }}</span>
              </div>
              <div class="detail-item" v-if="detailInv.date_reponse">
                <span class="detail-label">Date de réponse</span>
                <span>{{ formatDate(detailInv.date_reponse) }}</span>
              </div>
              <div class="detail-item" v-if="detailInv.token" style="grid-column: span 2;">
                <span class="detail-label">Lien RSVP</span>
                <div style="display: flex; gap: 8px; align-items: center; background: rgba(132,89,54,0.05); padding: 8px 12px; border-radius: 8px; border: 1px solid rgba(132,89,54,0.1); margin-top: 4px;">
                  <a :href="`/rsvp/${detailInv.token}`" target="_blank" class="inv-email" style="flex: 1; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; font-family: monospace; font-size: 0.8rem; font-weight: 600;">
                    {{ getFullRsvpUrl(detailInv.token) }}
                  </a>
                  <button type="button" @click="copyRsvpLink(detailInv.token)" class="btn-select-all" style="padding: 4px 10px; font-size: 11px; white-space: nowrap; margin-left: auto; border-radius: 6px;">
                    <AppIcon :name="copySuccess ? 'check-circle' : 'copy'" :size="12" />
                    {{ copySuccess ? 'Copié !' : 'Copier' }}
                  </button>
                </div>
              </div>
            </div>
            <div v-if="detailInv.token" class="detail-qr">
              <img :src="`${apiUrl}/api/invitations/qr/${detailInv.token}`" :alt="`QR ${detailInv.invites?.nom}`" class="qr-img" />
              <a :href="`${apiUrl}/api/invitations/qr/${detailInv.token}`" target="_blank" class="btn-dl-qr">
                <AppIcon name="download" :size="16" /> Télécharger le QR code
              </a>
            </div>
            <div class="modal-actions">
              <button class="btn-cancel" @click="showDetail = false">Fermer</button>
            </div>
          </div>
        </div>
      </div>
    </Teleport>

    <!-- ─── Modal Suppression ─── -->
    <Teleport to="body">
      <div v-if="showDeleteModal" class="modal-backdrop" @click.self="showDeleteModal = false">
        <div class="modal-box modal-confirm form-card">
          <div class="fh fh-s">
            <div class="fh-icon"><AppIcon name="trash" :size="22" /></div>
            <div class="fh-title">Supprimer l'invitation</div>
          </div>
          <div class="fb">
            <p class="confirm-text">
              Supprimer l'invitation de
              <strong>{{ deletingInv?.invites?.prenom }} {{ deletingInv?.invites?.nom }}</strong> ?
            </p>
            <div v-if="deleteError" class="form-error-msg">
              <AppIcon name="alert-triangle" :size="15" /> {{ deleteError }}
            </div>
            <div class="modal-actions">
              <button class="btn-cancel" @click="showDeleteModal = false">Annuler</button>
              <button class="bsub bsub-s modal-submit" @click="doDelete" :disabled="deleting">
                <AppIcon :name="deleting ? 'loader' : 'trash'" :size="16" />
                {{ deleting ? 'Suppression…' : 'Supprimer' }}
              </button>
            </div>
          </div>
        </div>
      </div>
    </Teleport>

    <!-- ─── Modal de confirmation ─── -->
    <Teleport to="body">
      <div v-if="confirmModal.open" class="modal-backdrop" @click.self="closeConfirmModal">
        <div class="modal-box modal-confirm form-card">
          <div class="fh fh-s">
            <div class="fh-icon"><AppIcon name="alert-triangle" :size="22" /></div>
            <div class="fh-title">{{ confirmModal.title }}</div>
          </div>
          <div class="fb">
            <p class="confirm-text" v-html="confirmModal.message"></p>
            <div class="modal-actions">
              <button class="btn-cancel" @click="closeConfirmModal">Annuler</button>
              <button class="bsub bsub-s modal-submit" @click="confirmAction" :disabled="confirmModal.loading">
                <AppIcon :name="confirmModal.loading ? 'loader' : 'check'" :size="16" />
                {{ confirmModal.loading ? 'Traitement…' : confirmModal.confirmLabel }}
              </button>
            </div>
          </div>
        </div>
      </div>
    </Teleport>

    <!-- ─── Modal de notification ─── -->
    <Teleport to="body">
      <div v-if="notificationModal.open" class="modal-backdrop" @click.self="closeNotificationModal">
        <div class="modal-box modal-confirm form-card" :class="notificationModal.type">
          <div class="fh fh-s">
            <div class="fh-icon">
              <AppIcon :name="notificationModal.type === 'error' ? 'alert-triangle' : (notificationModal.type === 'info' ? 'info' : 'check-circle')" :size="22" />
            </div>
            <div class="fh-title">{{ notificationModal.title }}</div>
          </div>
          <div class="fb">
            <p class="confirm-text" style="white-space: pre-line;">{{ notificationModal.message }}</p>
            <div class="modal-actions">
              <button class="bsub bsub-s modal-submit" @click="closeNotificationModal">
                <AppIcon name="check" :size="16" /> OK
              </button>
            </div>
          </div>
        </div>
      </div>
    </Teleport>

  </div>
</template>

<script setup>
import { ref, computed, onMounted } from 'vue'
import { useRoute } from 'vue-router'
import { useApiStore } from '../store/api.js'
import { normalizeEmail, isValidEmail } from '../utils/emailValidator.js'
import AppIcon from '../components/AppIcon.vue'

const route = useRoute()
const api = useApiStore()
const apiUrl = import.meta.env.VITE_API_URL || 'http://localhost:3000'

const eventId = route.params.eventId
const evenement = ref(null)
const loading = ref(false)
const invitationRequests = ref([])
const invitationRequestsLoading = ref(true)
const invitationRequestsError = ref('')
const search = ref('')
const filterStatut = ref('')
const showAddModal = ref(false)
const showDetail = ref(false)
const showDeleteModal = ref(false)
const detailInv = ref(null)
const deletingInv = ref(null)
const deleting = ref(false)
const deleteError = ref('')
const sending = ref(false)
const adding = ref(false)
const updatingNames = ref(false)
const exportingExcel = ref(false)
const addError = ref('')
const modalSearch = ref('')
const selectedGroup = ref('')
const selectedIds = ref(new Set())
const pendingImportRecords = ref(null)
const confirmModal = ref({
  open: false,
  title: '',
  message: '',
  confirmLabel: 'Confirmer',
  loading: false,
  action: null
})
const notificationModal = ref({
  open: false,
  title: '',
  message: '',
  type: 'success'
})

function showNotification({ title, message, type = 'success' }) {
  notificationModal.value = { open: true, title, message, type }
}

function closeNotificationModal() {
  notificationModal.value = { ...notificationModal.value, open: false }
}

function openConfirmModal({ title, message, confirmLabel = 'Confirmer', action }) {
  confirmModal.value = {
    open: true,
    title,
    message,
    confirmLabel,
    loading: false,
    action
  }
}

function closeConfirmModal() {
  confirmModal.value = { ...confirmModal.value, open: false, loading: false, action: null }
}

async function confirmAction() {
  if (!confirmModal.value.action) {
    closeConfirmModal()
    return
  }

  confirmModal.value.loading = true
  try {
    await confirmModal.value.action()
  } finally {
    confirmModal.value.loading = false
    closeConfirmModal()
  }
}

onMounted(async () => {
  loading.value = true
  try {
    const [evtList] = await Promise.allSettled([
      api.get('/api/evenements'),
      api.fetchInvitations(eventId),
      api.fetchInvites(),
      loadInvitationRequests()
    ])
    if (evtList.status === 'fulfilled') {
      evenement.value = (evtList.value || []).find(e => String(e.id) === String(eventId)) || null
    }
  } finally {
    loading.value = false
  }
})

async function loadInvitationRequests() {
  invitationRequestsLoading.value = true
  invitationRequestsError.value = ''
  try {
    invitationRequests.value = await api.get(`/api/invitation-requests?event_id=${encodeURIComponent(eventId)}`) || []
  } catch (error) {
    invitationRequestsError.value = error.message || 'Erreur inconnue'
  } finally {
    invitationRequestsLoading.value = false
  }
}

const stats = computed(() => {
  const list = api.invitations
  return {
    total: list.length,
    envoyes: list.filter(i => i.statut === 'envoye').length,
    inscrits: list.filter(i => i.statut === 'inscrit').length,
    declines: list.filter(i => i.statut === 'decline').length,
    presents: list.filter(i => i.statut === 'present').length,
  }
})

const requestStats = computed(() => ({
  total: invitationRequests.value.length,
  pending: invitationRequests.value.filter(request => request.status === 'pending').length,
  processing: invitationRequests.value.filter(request => request.status === 'processing').length,
  approved: invitationRequests.value.filter(request => request.status === 'approved').length,
  rejected: invitationRequests.value.filter(request => request.status === 'rejected').length
}))

const responseStats = computed(() => {
  const list = api.invitations || []
  const answered = list.filter(invitation => invitation.date_reponse)
  const responseRate = list.length ? Math.round((answered.length / list.length) * 100) : 0
  const eventEnd = evenement.value?.date_fin ? new Date(evenement.value.date_fin) : null
  const eventHasEnded = eventEnd && !Number.isNaN(eventEnd.getTime()) && eventEnd.getTime() <= Date.now()
  const totalResponseTime = answered.reduce((total, invitation) => {
    if (!invitation.date_envoi) return total
    const delay = new Date(invitation.date_reponse) - new Date(invitation.date_envoi)
    return delay >= 0 ? total + delay : total
  }, 0)
  const measuredResponses = answered.filter(invitation => invitation.date_envoi && new Date(invitation.date_reponse) >= new Date(invitation.date_envoi)).length
  return {
    responseRate,
    noShows: eventHasEnded ? list.filter(invitation => invitation.statut === 'inscrit').length : 0,
    averageDays: measuredResponses ? Math.round((totalResponseTime / measuredResponses / 86400000) * 10) / 10 : 0
  }
})

function pct(n) {
  if (!stats.value.total) return 0
  return Math.round((n / stats.value.total) * 100)
}

const profileStats = computed(() => {
  const invitations = api.invitations || []
  const presents = invitations.filter(i => i.statut === 'present' && i.invites)
  
  const orgMap = {}
  const jobMap = {}
  
  presents.forEach(inv => {
    const org = (inv.invites.organisation || 'Non spécifié').trim() || 'Non spécifié'
    const job = (inv.invites.titre_poste || 'Non spécifié').trim() || 'Non spécifié'
    
    orgMap[org] = (orgMap[org] || 0) + 1
    jobMap[job] = (jobMap[job] || 0) + 1
  })
  
  const topOrgs = Object.entries(orgMap)
    .map(([name, count]) => ({ name, count }))
    .sort((a, b) => b.count - a.count)
    .slice(0, 5)
    
  const topJobs = Object.entries(jobMap)
    .map(([name, count]) => ({ name, count }))
    .sort((a, b) => b.count - a.count)
    .slice(0, 5)
    
  return { topOrgs, topJobs }
})

const pendingCount = computed(() =>
  api.invitations.filter(i => i.statut === 'pas_de_reaction').length
)

const canSendReminders = computed(() => {
  const eventStart = new Date(evenement.value?.date_debut)
  if (!evenement.value?.date_debut || Number.isNaN(eventStart.getTime())) return false

  const now = new Date()
  const today = Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate())
  const eventDay = Date.UTC(eventStart.getUTCFullYear(), eventStart.getUTCMonth(), eventStart.getUTCDate())
  return today < eventDay
})

const reminderCount = computed(() =>
  canSendReminders.value
    ? api.invitations.filter(i => i.statut === 'envoye' && !i.date_reponse).length
    : 0
)

const attendanceReminderCount = computed(() =>
  canSendReminders.value
    ? api.invitations.filter(i => i.statut === 'inscrit').length
    : 0
)

const filteredInvitations = computed(() => {
  let list = api.invitations
  if (filterStatut.value) list = list.filter(i => i.statut === filterStatut.value)
  if (search.value.trim()) {
    const q = search.value.toLowerCase()
    list = list.filter(i =>
      (i.invites?.nom || '').toLowerCase().includes(q) ||
      (i.invites?.prenom || '').toLowerCase().includes(q) ||
      (i.invites?.email || '').toLowerCase().includes(q) ||
      (i.invites?.organisation || '').toLowerCase().includes(q)
    )
  }
  return list
})

const alreadyInvited = computed(() => {
  const ids = new Set()
  api.invitations.forEach(i => { if (i.invites?.id) ids.add(i.invites.id) })
  return ids
})

const existingNameChanges = computed(() => {
  if (!pendingImportRecords.value) return []
  const existingById = new Map(api.invites.map(invite => [String(invite.id), invite]))
  return pendingImportRecords.value.filter(record => {
    if (!record.existingId) return false
    const existing = existingById.get(String(record.existingId))
    return existing && (existing.prenom !== record.prenom || existing.nom !== record.nom)
  })
})

const availableContactGroups = computed(() => {
  const contacts = pendingImportRecords.value || api.invites
  const groups = new Set(contacts.flatMap(contact => Array.isArray(contact.groupes) ? contact.groupes : []).filter(Boolean))
  return [...groups].sort((a, b) => a.localeCompare(b, 'fr'))
})

const filteredContacts = computed(() => {
  let list = pendingImportRecords.value || api.invites
  if (selectedGroup.value) {
    list = list.filter(contact => Array.isArray(contact.groupes) && contact.groupes.includes(selectedGroup.value))
  }
  if (modalSearch.value.trim()) {
    const q = modalSearch.value.toLowerCase()
    list = list.filter(c =>
      (c.nom || '').toLowerCase().includes(q) ||
      (c.prenom || '').toLowerCase().includes(q) ||
      (c.email || '').toLowerCase().includes(q) ||
      (c.organisation || '').toLowerCase().includes(q)
    )
  }
  return list
})

const selectableContacts = computed(() =>
  filteredContacts.value.filter(contact => !alreadyInvited.value.has(contact.id))
)

function selectAll() {
  selectableContacts.value.forEach(contact => selectedIds.value.add(contact.id))
}

function toggleContact(id) {
  if (selectedIds.value.has(id)) selectedIds.value.delete(id)
  else selectedIds.value.add(id)
}

function formatDate(d) {
  if (!d) return ''
  try {
    return new Intl.DateTimeFormat('fr-FR', {
      day: 'numeric', month: 'long', year: 'numeric',
      hour: '2-digit', minute: '2-digit'
    }).format(new Date(d))
  } catch { return d }
}

function formatShortDate(d) {
  if (!d) return ''
  try {
    return new Intl.DateTimeFormat('fr-FR', { day: 'numeric', month: 'short', year: 'numeric' }).format(new Date(d))
  } catch { return d }
}

function initials(person) {
  if (!person) return '?'
  return ((person.prenom || '').charAt(0) + (person.nom || '').charAt(0)).toUpperCase() || '?'
}

function statutLabel(s) {
  const map = { pas_de_reaction: 'Pas de réaction', envoye: 'Envoyé', inscrit: 'Inscrit', liste_attente: 'Liste d’attente', decline: 'Décliné', present: 'Présent' }
  return map[s] || s
}

function statutClass(s) {
  const map = { pas_de_reaction: 'badge-gray', envoye: 'badge-blue', inscrit: 'badge-green', liste_attente: 'badge-purple', decline: 'badge-red', present: 'badge-blue' }
  return map[s] || 'badge-gray'
}

async function updateStatut(inv, newStatut) {
  try {
    const updated = await api.put(`/api/invitations/${inv.id}`, { statut: newStatut })
    const idx = api.invitations.findIndex(i => i.id === inv.id)
    if (idx !== -1) api.invitations[idx] = { ...api.invitations[idx], ...updated }
  } catch (err) {
    console.error('Erreur statut:', err)
  }
}

async function reissueQr(inv) {
  openConfirmModal({
    title: 'Réémettre le QR code',
    message: `Réémettre le QR code de ${inv.invites?.prenom || ''} ${inv.invites?.nom || ''} ?\n\nL’ancien QR sera invalidé.`,
    confirmLabel: 'Réémettre',
    action: async () => {
      try {
        const updated = await api.post(`/api/invitations/${inv.id}/reissue`, {})
        Object.assign(inv, updated)
        showNotification({
          title: 'QR réémis',
          message: `Le nouveau QR code a bien été généré pour ${inv.invites?.prenom || ''} ${inv.invites?.nom || ''}.`,
          type: 'success'
        })
      } catch (err) {
        showNotification({
          title: 'Erreur',
          message: `Impossible de réémettre le QR code : ${err.message}`,
          type: 'error'
        })
      }
    }
  })
}

async function revokeQr(inv) {
  openConfirmModal({
    title: 'Révoquer le QR code',
    message: `Révoquer définitivement le QR code de ${inv.invites?.prenom || ''} ${inv.invites?.nom || ''} ?`,
    confirmLabel: 'Révoquer',
    action: async () => {
      try {
        const updated = await api.post(`/api/invitations/${inv.id}/revoke`, {})
        Object.assign(inv, updated)
        showNotification({
          title: 'QR révoqué',
          message: `Le QR code de ${inv.invites?.prenom || ''} ${inv.invites?.nom || ''} a été révoqué avec succès.`,
          type: 'success'
        })
      } catch (err) {
        showNotification({
          title: 'Erreur',
          message: `Impossible de révoquer le QR code : ${err.message}`,
          type: 'error'
        })
      }
    }
  })
}

async function sendPending() {
  const pendingInvites = api.invitations.filter(i => i.statut === 'pas_de_reaction')
  await sendInvitationBatch(pendingInvites, 'Envoi terminé')
}

async function sendReminders() {
  const pendingInvites = api.invitations.filter(i => i.statut === 'envoye' && !i.date_reponse)
  await sendInvitationBatch(pendingInvites, 'Relances terminées', true)
}

function confirmAttendanceReminders() {
  if (!attendanceReminderCount.value) return

  openConfirmModal({
    title: 'Rappeler les participants confirmés',
    message: `Envoyer un rappel par e-mail aux ${attendanceReminderCount.value} personne(s) ayant confirmé leur présence ?`,
    confirmLabel: 'Envoyer les rappels',
    action: () => {
      const confirmedInvites = api.invitations.filter(i => i.statut === 'inscrit')
      return sendInvitationBatch(confirmedInvites, 'Rappels aux participants terminés', false, true)
    }
  })
}

async function sendInvitationBatch(pendingInvites, label, reminder = false, attendanceReminder = false) {
  const ids = pendingInvites.map(i => i.id)
  if (ids.length === 0) return

  sending.value = true
  try {
    const res = await api.post(`/api/invitations/send`, {
      invitation_ids: ids,
      reminder,
      attendance_reminder: attendanceReminder
    })
    const failedReasons = res.results ? res.results.filter(r => r.status === 'failed').map(r => '- ' + (r.error || 'Erreur inconnue')).join('\n') : ''
    showNotification({
      title: label,
      message: `Succès: ${res.sent}\nÉchecs: ${res.failed}\nIgnorés: ${res.skipped}${failedReasons ? '\n\nCauses des échecs :\n' + failedReasons : ''}`,
      type: res.failed > 0 ? 'info' : 'success'
    })
    await api.fetchInvitations(eventId)
  } catch (err) {
    console.error(err)
    showNotification({ title: 'Erreur', message: 'Erreur: ' + err.message, type: 'error' })
  } finally {
    sending.value = false
  }
}

function printEventReport() {
  const report = [
    ['Invitations totales', stats.value.total],
    ['Invitations envoyées', stats.value.envoyes],
    ['Confirmations', stats.value.inscrits],
    ['Refus', stats.value.declines],
    ['Présents', stats.value.presents],
    ['Demandes d’invitation reçues', requestStats.value.total],
    ['Demandes en attente', requestStats.value.pending],
    ['Demandes en traitement', requestStats.value.processing],
    ['Demandes approuvées', requestStats.value.approved],
    ['Demandes refusées', requestStats.value.rejected],
    ['Absents après l’événement', responseStats.value.noShows],
    ['Taux de réponse', `${responseStats.value.responseRate}%`],
    ['Délai moyen de réponse', `${responseStats.value.averageDays} jour(s)`]
  ]
  const printWindow = window.open('', '_blank', 'width=900,height=700')
  if (!printWindow) return
  const rows = report.map(([label, value]) => `<tr><th>${label}</th><td>${value ?? 0}</td></tr>`).join('')
  printWindow.document.write(`<!doctype html><html lang="fr"><head><meta charset="utf-8"><title>Rapport - ${eventName()}</title><style>body{font-family:Arial,sans-serif;color:#241b16;padding:30px}h1{color:#845936;border-bottom:2px solid #b1222a;padding-bottom:12px}table{border-collapse:collapse;width:100%;max-width:700px}th,td{text-align:left;padding:12px;border-bottom:1px solid #ddd}td{font-size:20px;font-weight:bold;color:#b1222a}</style></head><body><h1>${eventName()}</h1><p>Rapport des invitations généré le ${new Date().toLocaleString('fr-FR')}</p><table>${rows}</table><script>window.onload=()=>window.print()<\/script></body></html>`)
  printWindow.document.close()
}

function eventName() {
  return String(evenement.value?.titre || 'Événement').replace(/[<>&"']/g, '')
}

async function exportInvitationsExcel() {
  if (!api.invitations.length || exportingExcel.value) return

  exportingExcel.value = true
  try {
    const XLSX = await import('xlsx')
    const rows = [...api.invitations]
      .sort((a, b) => {
        const nameA = `${a.invites?.nom || ''} ${a.invites?.prenom || ''}`.trim()
        const nameB = `${b.invites?.nom || ''} ${b.invites?.prenom || ''}`.trim()
        return nameA.localeCompare(nameB, 'fr', { sensitivity: 'base' })
      })
      .map(invitation => {
        const invite = invitation.invites || {}
        return {
          'Prénom': invite.prenom || '',
          'Nom': invite.nom || '',
          'Email': invite.email || '',
          'Téléphone': invite.telephone || '',
          'Organisation': invite.organisation || '',
          'Fonction': invite.titre_poste || '',
          'Catégorie': invite.categorie || '',
          'Statut': statutLabel(invitation.statut),
          'Date d’envoi': invitation.date_envoi ? formatDate(invitation.date_envoi) : '',
          'Date de réponse': invitation.date_reponse ? formatDate(invitation.date_reponse) : '',
          'Heure d’arrivée': invitation.heure_arrivee ? formatDate(invitation.heure_arrivee) : '',
          'Notes RSVP': invitation.notes_rsvp || ''
        }
      })

    const worksheet = XLSX.utils.json_to_sheet(rows)
    worksheet['!cols'] = [
      { wch: 20 }, { wch: 24 }, { wch: 34 }, { wch: 18 }, { wch: 28 },
      { wch: 24 }, { wch: 18 }, { wch: 18 }, { wch: 24 }, { wch: 24 },
      { wch: 24 }, { wch: 40 }
    ]
    const workbook = XLSX.utils.book_new()
    XLSX.utils.book_append_sheet(workbook, worksheet, 'Invités')

    const safeEventName = eventName()
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '')
      .replace(/[^a-z0-9]+/gi, '-')
      .replace(/^-|-$/g, '')
      .toLowerCase() || 'evenement'
    const date = new Date().toISOString().slice(0, 10)
    XLSX.writeFile(workbook, `invitations-${safeEventName}-${date}.xlsx`)
    showNotification({
      title: 'Liste exportée',
      message: `${rows.length} invité(s) exporté(s), tous statuts confondus.`,
      type: 'success'
    })
  } catch (error) {
    console.error(error)
    showNotification({
      title: 'Erreur',
      message: 'Impossible de générer le fichier Excel.',
      type: 'error'
    })
  } finally {
    exportingExcel.value = false
  }
}

async function openAddInvites() {
  modalSearch.value = ''
  selectedGroup.value = ''
  selectedIds.value = new Set()
  pendingImportRecords.value = null
  addError.value = ''
  if (!api.invites.length) await api.fetchInvites()
  showAddModal.value = true
}

async function addInvitations() {
  if (!selectedIds.value.size) return
  adding.value = true
  addError.value = ''
  try {
    if (pendingImportRecords.value) {
      const selectedRecords = pendingImportRecords.value.filter(record => selectedIds.value.has(record.id))
      const newRecords = selectedRecords
        .filter(record => !record.existingId)
        .map(({ id, existingId, ...record }) => record)

      if (newRecords.length) {
        await api.post('/api/invites/bulk', { invites: newRecords })
      }
      await api.fetchInvites()

      const inviteByEmail = new Map(
        api.invites
          .filter(invite => invite.email)
          .map(invite => [normalizeEmail(invite.email), invite.id])
      )
      const inviteIds = [...new Set(selectedRecords
        .map(record => record.existingId || inviteByEmail.get(record.email))
        .filter(Boolean))]
        .filter(id => !alreadyInvited.value.has(id))

      if (!inviteIds.length) {
        addError.value = 'Aucun nouveau destinataire à inviter pour cet événement.'
        return
      }

      const created = await api.post('/api/invitations', { evenement_id: eventId, invite_ids: inviteIds })
      const invitationIds = (created.invitations || []).map(invitation => invitation.id)
      if (!invitationIds.length) {
        throw new Error('Les invitations n’ont pas pu être créées.')
      }

      pendingImportRecords.value = null
      selectedIds.value = new Set()
      showAddModal.value = false

      let result
      try {
        result = await api.post('/api/invitations/send', { invitation_ids: invitationIds })
      } catch (sendError) {
        let refreshMessage = ''
        try {
          await api.fetchInvitations(eventId)
        } catch (refreshError) {
          console.error(refreshError)
          refreshMessage = ' La liste des invitations n’a pas pu être actualisée.'
        }
        showNotification({
          title: 'Invitations créées, envoi non confirmé',
          message: `${sendError.message || 'Erreur lors de l’envoi.'} Les invitations restent disponibles dans la liste de cet événement.${refreshMessage}`,
          type: 'error'
        })
        return
      }

      try {
        await api.fetchInvitations(eventId)
      } catch (refreshError) {
        console.error(refreshError)
        showNotification({
          title: 'Envoi effectué, actualisation impossible',
          message: 'Les invitations ont été envoyées, mais la liste n’a pas pu être actualisée.',
          type: 'error'
        })
        return
      }

      showNotification({
        title: result.failed || result.skipped ? 'Envoi partiel' : 'Envoi terminé',
        message: `${result.sent || 0} invitation(s) envoyée(s), ${result.failed || 0} échec(s), ${result.skipped || 0} ignorée(s).`,
        type: result.failed || result.skipped ? 'error' : 'success'
      })
      return
    }

    const ids = [...selectedIds.value]
    await api.post('/api/invitations', { evenement_id: eventId, invite_ids: ids })
    await api.fetchInvitations(eventId)
    showAddModal.value = false
  } catch (err) {
    addError.value = err.message || 'Erreur lors de l\'ajout.'
  } finally {
    adding.value = false
  }
}

function clearPendingImport() {
  pendingImportRecords.value = null
  selectedIds.value = new Set()
  modalSearch.value = ''
  addError.value = ''
}

async function updateImportedNames() {
  const records = [...existingNameChanges.value]
  if (!records.length || updatingNames.value) return

  updatingNames.value = true
  let updatedCount = 0
  const failures = []

  try {
    for (let i = 0; i < records.length; i += 10) {
      const batch = records.slice(i, i + 10)
      const results = await Promise.all(batch.map(async record => {
        try {
          const updated = await api.put(`/api/invites/${record.existingId}`, {
            prenom: record.prenom,
            nom: record.nom
          })
          const index = api.invites.findIndex(invite => String(invite.id) === String(updated.id))
          if (index !== -1) api.invites[index] = updated
          return { success: true }
        } catch (error) {
          return { success: false, email: record.email, error: error.message || 'Erreur de mise à jour' }
        }
      }))

      updatedCount += results.filter(result => result.success).length
      failures.push(...results.filter(result => !result.success))
    }

    let refreshWarning = ''
    try {
      await api.fetchInvites()
      await api.fetchInvitations(eventId)
    } catch (error) {
      console.error(error)
      refreshWarning = ' La liste n’a pas pu être actualisée automatiquement.'
    }

    const failureMessage = failures.length
      ? ` ${failures.length} échec(s) de mise à jour; réessayez ou modifiez les fiches concernées manuellement.`
      : ''
    showNotification({
      title: failures.length ? 'Correction partielle' : 'Noms corrigés',
      message: `${updatedCount} contact(s) corrigé(s). Aucune invitation n’a été renvoyée.${failureMessage}${refreshWarning}`,
      type: failures.length || refreshWarning ? 'error' : 'success'
    })
  } finally {
    updatingNames.value = false
  }
}

function openDetail(inv) {
  detailInv.value = inv
  showDetail.value = true
}

function confirmDelete(inv) {
  deletingInv.value = inv
  deleteError.value = ''
  showDeleteModal.value = true
}

async function doDelete() {
  if (!deletingInv.value) return
  deleting.value = true
  deleteError.value = ''
  try {
    await api.del(`/api/invitations/${deletingInv.value.id}`)
    api.invitations = api.invitations.filter(i => i.id !== deletingInv.value.id)
    showDeleteModal.value = false
    deletingInv.value = null
  } catch (err) {
    deleteError.value = err.message || 'Erreur lors de la suppression.'
  } finally {
    deleting.value = false
  }
}

const copySuccess = ref(false)

function getFullRsvpUrl(token) {
  return window.location.origin + '/rsvp/' + token
}

async function copyRsvpLink(token) {
  const url = getFullRsvpUrl(token)
  try {
    await navigator.clipboard.writeText(url)
    copySuccess.value = true
    setTimeout(() => {
      copySuccess.value = false
    }, 2000)
  } catch (err) {
    console.error('Erreur lors de la copie :', err)
  }
}

const syncing = ref(false)

async function syncNewsletterSubscribers() {
  syncing.value = true
  try {
    const subscribers = await api.get('/api/newsletter/subscribers')
    if (!subscribers || subscribers.length === 0) {
      showNotification({ title: 'Newsletter vide', message: 'Aucun abonné trouvé dans la newsletter.', type: 'info' })
      return
    }

    await api.fetchInvites()
    const existingEmails = new Set(api.invites.map(i => (i.email || '').toLowerCase().trim()).filter(Boolean))

    const recordsToImport = []
    subscribers.forEach(sub => {
      if (!sub.email) return
      const cleanEmail = sub.email.toLowerCase().trim()
      if (existingEmails.has(cleanEmail)) return

      let prenom = (sub.prenom || '').trim()
      let nom = (sub.nom || '').trim()
      
      if (!prenom && !nom) {
        const username = sub.email.split('@')[0]
        const parts = username.split(/[\._-]/)
        if (parts.length > 1) {
          prenom = parts[0].charAt(0).toUpperCase() + parts[0].slice(1)
          nom = parts.slice(1).join(' ').replace(/\b\w/g, c => c.toUpperCase())
        } else {
          prenom = username.charAt(0).toUpperCase() + username.slice(1)
          nom = 'Abonné'
        }
      }

      recordsToImport.push({
        prenom: prenom || 'Abonné',
        nom: nom || 'Newsletter',
        email: sub.email,
        telephone: '',
        organisation: sub.institution || '',
        titre_poste: sub.fonction || '',
        notes: 'Importé depuis la newsletter'
      })
    })

    if (recordsToImport.length === 0) {
      showNotification({ title: 'Aucun import', message: 'Tous vos abonnés de la newsletter figurent déjà dans vos contacts.', type: 'info' })
      return
    }

    const result = await api.post('/api/invites/bulk', { invites: recordsToImport })
    showNotification({
      title: 'Import terminé',
      message: `${result.created || recordsToImport.length} nouvel/nouveaux abonné(s) importé(s) comme contact(s) avec succès !`,
      type: 'success'
    })
    
    // Rafraîchir les contacts et recharger les invités existants
    await api.fetchInvites()
  } catch (err) {
    console.error(err)
    showNotification({ title: 'Erreur', message: 'Erreur lors de la synchronisation : ' + err.message, type: 'error' })
  } finally {
    syncing.value = false
  }
}

const fileInput = ref(null)

async function importExcelOrCSV(event) {
  const file = event.target.files[0]
  if (!file) return
  const isCsv = /\.csv$/i.test(file.name)
  try {
    const reader = new FileReader()
    reader.onload = async (e) => {
      try {
        const XLSX = await import('xlsx')
        const data = isCsv ? e.target.result : new Uint8Array(e.target.result)
        const workbook = XLSX.read(data, { type: isCsv ? 'string' : 'array' })
        const firstSheetName = workbook.SheetNames[0]
        const worksheet = workbook.Sheets[firstSheetName]
        const rawRows = XLSX.utils.sheet_to_json(worksheet, { header: 1, defval: "" })
        
        const normalizeHeader = str => String(str || '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').trim()
        
        let headerRowIndex = rawRows.findIndex(row => 
          Array.isArray(row) && row.some(cell => {
            const norm = normalizeHeader(cell)
            return norm === 'contact' || norm === 'email' || norm === 'nom' || norm === 'e-mail' || norm === 'courriel'
          })
        )
        if (headerRowIndex === -1) headerRowIndex = 0

        const headers = (rawRows[headerRowIndex] || []).map(h => String(h || '').trim())
        const dataRows = rawRows.slice(headerRowIndex + 1)

        const json = dataRows
          .filter(row => Array.isArray(row) && row.some(c => String(c || '').trim() !== ''))
          .map(row => {
            const obj = {}
            headers.forEach((h, i) => {
              if (h) obj[h] = row[i] !== undefined ? row[i] : ""
            })
            return obj
          })
        
        const records = []
        let rejectedCount = 0
        
        json.forEach(row => {
          // Normalisation des clés sans accents ni espaces pour la comparaison
          const normalizeKey = k => k.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/\([^)]*\)/g, '').replace(/[_-]+/g, ' ').replace(/\s+/g, ' ').trim()

          const pKey = Object.keys(row).find(k => ['prenom', 'prenoms', 'first name', 'firstname', 'givenname'].includes(normalizeKey(k)))
          const nKey = Object.keys(row).find(k => ['nom', 'last name', 'lastname', 'familyname', 'surname'].includes(normalizeKey(k)))
          const eKey = Object.keys(row).find(k => ['email', 'e mail', 'mail', 'courriel', 'adresse email', 'adresse e mail'].includes(normalizeKey(k)))
          const tKey = Object.keys(row).find(k => ['telephone', 'tel', 'phone', 'mobile', 'cellulaire', 'contact tel'].includes(normalizeKey(k)))
          const oKey = Object.keys(row).find(k => ['organisation', 'organization', 'societe', 'entreprise', 'company', 'institution', 'entite', 'entity'].includes(normalizeKey(k)))
          const posKey = Object.keys(row).find(k => ['poste', 'fonction', 'position', 'role', 'job'].includes(normalizeKey(k))) || Object.keys(row).find(k => ['titre', 'title'].includes(normalizeKey(k)))
          const notesKey = Object.keys(row).find(k => ['notes', 'note', 'observation', 'observations', 'commentaire', 'commentaires'].includes(normalizeKey(k)))
          const categoryKey = Object.keys(row).find(k => ['categorie', 'category'].includes(normalizeKey(k)))
          const groupsKey = Object.keys(row).find(k => ['groupe', 'groupes', 'group', 'groups', 'tag', 'tags', 'etiquette', 'etiquettes', 'label', 'labels', 'groupe etiquette', 'groupes etiquettes', 'groupe / etiquette', 'groupes / etiquettes'].includes(normalizeKey(k)))
          
          let prenom = pKey ? String(row[pKey]).trim() : ''
          let nom = nKey ? String(row[nKey]).trim() : ''
          let email = eKey ? String(row[eKey]).trim() : ''
          const telephone = tKey ? String(row[tKey]).trim() : ''
          const organisation = oKey ? String(row[oKey]).trim() : ''
          const titre_poste = posKey ? String(row[posKey]).trim() : ''
          const notes = notesKey ? String(row[notesKey]).trim() : ''
          const categorie = categoryKey ? String(row[categoryKey]).trim() : 'Participant'
          const groupes = groupsKey
            ? String(row[groupsKey]).split(/[;,]/).map(group => group.trim()).filter(Boolean)
            : []

          const normalizedEmail = normalizeEmail(email)
          if (!normalizedEmail) {
            rejectedCount++
            return
          }
          email = normalizedEmail

          if (!prenom && !nom) {
            const fullnameKey = Object.keys(row).find(k => {
              const nk = normalizeKey(k)
              return nk === 'contact' ||
                     nk.includes('nom complet') || 
                     nk.includes('nom prenom') || 
                     nk.includes('prenom nom') ||
                     nk === 'name' || 
                     nk === 'fullname'
            })
            if (fullnameKey && row[fullnameKey]) {
              const parts = String(row[fullnameKey]).trim().split(/\s+/)
              if (parts.length > 1) {
                prenom = parts[0]
                nom = parts.slice(1).join(' ')
              } else if (parts.length === 1 && parts[0]) {
                prenom = parts[0]
                nom = parts[0]
              }
            }
          } else if (!prenom && nom) {
            prenom = nom
          } else if (prenom && !nom) {
            nom = prenom
          }

          if (prenom && nom) {
            records.push({ prenom, nom, email, telephone, organisation, titre_poste, categorie, groupes, notes })
          } else {
            rejectedCount++
          }
        })

        if (records.length === 0) {
          showNotification({ title: 'Fichier sans destinataire valide', message: 'Aucune ligne avec un prénom, un nom et une adresse email valide n’a été trouvée.', type: 'info' })
          return
        }

        await api.fetchInvites()
        const existingByEmail = new Map(
          api.invites
            .filter(invite => invite.email)
            .map(invite => [normalizeEmail(invite.email), invite])
        )
        const seenEmails = new Set()
        const stagedRecords = records
          .filter(record => {
            if (seenEmails.has(record.email)) return false
            seenEmails.add(record.email)
            return true
          })
          .map(record => {
            const existing = existingByEmail.get(record.email)
            return {
              ...record,
              id: existing?.id || `import:${record.email}`,
              existingId: existing?.id || null
            }
          })

        pendingImportRecords.value = stagedRecords
        modalSearch.value = ''
        selectedGroup.value = ''
        selectedIds.value = new Set(
          stagedRecords
            .filter(record => !record.existingId || !alreadyInvited.value.has(record.existingId))
            .map(record => record.id)
        )
        addError.value = ''

        showNotification({
          title: 'Liste prête à envoyer',
          message: `${selectedIds.value.size} destinataire(s) du fichier ont été sélectionnés. Les contacts ne seront ajoutés qu’au moment de l’envoi.${rejectedCount ? ` ${rejectedCount} ligne(s) ignorée(s) pour email invalide ou identité manquante.` : ''}`,
          type: 'success'
        })
      } catch (err) {
        console.error(err)
        showNotification({
          title: 'Erreur',
          message: err.message || 'Erreur lors de la lecture du fichier. Assurez-vous qu\'il s\'agit d\'un fichier Excel ou CSV valide.',
          type: 'error'
        })
      }
    }
    if (isCsv) reader.readAsText(file, 'UTF-8')
    else reader.readAsArrayBuffer(file)
  } catch (err) {
    console.error(err)
  } finally {
    if (fileInput.value) fileInput.value.value = ''
  }
}
</script>

<style scoped>
.inv-shell { display: flex; flex-direction: column; gap: 20px; }

/* Stats bar */
.inv-stats-bar {
  display: flex; gap: 24px; flex-wrap: wrap;
  padding-top: 12px; padding-bottom: 12px;
  border-top: 1px solid rgba(132,89,54,.1);
}
.inv-stat { display: flex; align-items: baseline; gap: 8px; }
.inv-stat-num { font-size: 1.55rem; font-weight: 900; color: var(--rouge); }
.inv-stat.green .inv-stat-num { color: #2e7d32; }
.inv-stat.red .inv-stat-num { color: var(--rouge); }
.inv-stat.blue .inv-stat-num { color: #1565c0; }
.inv-stat-label { font-size: .76rem; font-weight: 700; color: var(--brun); opacity: .7; text-transform: uppercase; letter-spacing: .6px; }
.inv-requests-status, .inv-requests-error, .inv-requests-stats {
  padding-top: 12px;
  padding-bottom: 12px;
  border-top: 1px solid rgba(132,89,54,.1);
}
.inv-requests-status { color: var(--brun); opacity: .75; }
.inv-requests-error { display: flex; align-items: center; justify-content: space-between; gap: 12px; color: var(--rouge); }
.inv-requests-error button {
  flex: 0 0 auto;
  padding: 7px 12px;
  border: 1px solid rgba(177,34,42,.35);
  border-radius: 4px;
  background: transparent;
  color: var(--rouge);
  font: inherit;
  font-weight: 700;
  cursor: pointer;
}
.inv-requests-stats { display: flex; align-items: baseline; flex-wrap: wrap; gap: 10px 24px; }
.inv-requests-stats > strong { color: var(--brun); }
.inv-request-stat { display: flex; align-items: baseline; gap: 7px; }
.inv-request-stat b { color: var(--rouge); font-size: 1.15rem; }
.inv-request-stat span { color: var(--brun); font-size: .76rem; font-weight: 700; text-transform: uppercase; letter-spacing: .4px; opacity: .7; }

/* Toolbar */
.inv-toolbar {
  display: flex; flex-direction: column; gap: 12px; align-items: stretch;
  padding-top: 0; border-top: 1px solid rgba(132,89,54,.1);
}
.inv-search-wrap { position: relative; width: 100%; display: flex; align-items: center; }
.inv-search-icon {
  position: absolute; left: 14px; top: 50%; transform: translateY(-50%);
  color: var(--brun); opacity: .5; pointer-events: none;
}
.inv-search-input {
  width: 100%; padding: 10px 16px 10px 40px;
  border: 2px solid #e8ddd0; border-radius: 999px;
  font-size: .9rem; background: var(--creme); color: var(--noir);
  outline: none; transition: all .25s;
}
.inv-search-input:focus { border-color: var(--or); background: #fff; box-shadow: 0 0 0 4px rgba(249,178,51,.1); }
.inv-filter-select {
  padding: 10px 36px 10px 14px;
  border: 2px solid #e8ddd0; border-radius: 999px;
  font-size: .88rem; background: var(--creme); color: var(--noir);
  outline: none; transition: all .25s; min-width: 160px;
}
.inv-filter-select:focus { border-color: var(--or); }
.group-filter-hint { margin: 8px 0 0; color: rgba(36,27,22,.58); font-size: .8rem; }
.inv-actions { display: flex; flex-direction: column; gap: 10px; width: 100%; }

.btn-send {
  display: flex; align-items: center; gap: 8px;
  padding: 10px 18px; background: rgba(46,125,50,.1);
  color: #2e7d32; border: 1.5px solid rgba(46,125,50,.3);
  border-radius: 999px; font-size: .84rem; font-weight: 700;
  cursor: pointer; transition: all .25s; white-space: normal; justify-content: center; min-height: 44px;
}
.btn-send:hover:not(:disabled) { background: #2e7d32; color: #fff; }
.btn-send:disabled { opacity: .5; cursor: not-allowed; }

.btn-create {
  display: flex; align-items: center; gap: 8px;
  padding: 10px 20px; background: linear-gradient(135deg, var(--brun), var(--or));
  color: #fff; border: none; border-radius: 999px;
  font-size: .84rem; font-weight: 700; cursor: pointer;
  white-space: normal; transition: all .25s; justify-content: center; min-height: 44px;
  box-shadow: 0 6px 16px rgba(89,55,22,.2);
}
.btn-create:hover { transform: translateY(-1px); filter: brightness(1.06); }

.btn-scan {
  display: flex; align-items: center; gap: 8px;
  padding: 10px 18px; background: rgba(21,101,192,.1);
  color: #1565c0; border: 1.5px solid rgba(21,101,192,.3);
  border-radius: 999px; font-size: .84rem; font-weight: 700;
  cursor: pointer; transition: all .25s; white-space: normal; text-decoration: none; justify-content: center; min-height: 44px;
}
.btn-scan:hover { background: #1565c0; color: #fff; }

.inv-requests-link {
  color: #934329;
}
.inv-icon-action {
  display: inline-flex; align-items: center; justify-content: center;
  width: 44px; height: 44px; min-width: 44px; min-height: 44px; padding: 0;
  border: 1.5px solid rgba(180,83,50,.28); border-radius: 50%;
  background: rgba(180,83,50,.08); color: #934329; text-decoration: none;
  flex: 0 0 44px; cursor: pointer; transition: background .2s, color .2s, border-color .2s;
}
.inv-icon-action:hover { border-color: #b45332; background: #b45332; color: #fff; }
.inv-icon-action-blue { border-color: rgba(21,101,192,.3); background: rgba(21,101,192,.1); color: #1565c0; }
.inv-icon-action-blue:hover { border-color: #1565c0; background: #1565c0; color: #fff; }
.inv-icon-action:focus-visible { outline: 3px solid rgba(180,83,50,.35); outline-offset: 2px; }
.compact-action-label { display: none; }

/* Loading */
.inv-loading {
  display: flex; align-items: center; justify-content: center; gap: 14px;
  padding: 60px 20px; color: var(--brun); font-weight: 700; opacity: .7;
}

/* Table */
.inv-table-wrap { overflow-x: auto; }
.inv-table-wrap { overflow-x: auto; -webkit-overflow-scrolling: touch; }
.inv-table { width: 100%; border-collapse: collapse; min-width: 700px; }
.inv-table th {
  padding: 12px 16px;
  background: rgba(132,89,54,.05); color: var(--brun);
  font-size: .75rem; font-weight: 800; text-transform: uppercase; letter-spacing: .8px;
  text-align: left; border-bottom: 2px solid rgba(132,89,54,.1);
}
.col-actions { text-align: right; white-space: nowrap; }
.inv-row {
  border-bottom: 1px solid rgba(132,89,54,.07); cursor: pointer;
  transition: background .18s;
}
.inv-row:hover { background: rgba(249,178,51,.06); }
.inv-row td { padding: 12px 16px; font-size: .88rem; vertical-align: middle; }
.inv-name-cell { display: flex; align-items: center; gap: 11px; }
.inv-avatar {
  width: 36px; height: 36px; border-radius: 50%;
  background: linear-gradient(135deg, var(--brun), var(--or));
  color: #fff; font-size: .78rem; font-weight: 800;
  display: flex; align-items: center; justify-content: center; flex-shrink: 0;
}
.inv-avatar.sm { width: 30px; height: 30px; font-size: .7rem; }
.inv-fullname { font-weight: 700; }
.inv-org { font-size: .76rem; color: var(--brun); opacity: .6; margin-top: 2px; }
.inv-email { color: var(--brun); text-decoration: none; font-size: .86rem; }
.inv-email:hover { color: var(--rouge); text-decoration: underline; }
.inv-date { font-size: .82rem; color: #666; }
.inv-empty { color: rgba(132,89,54,.4); }

/* Statut badges */
.statut-badge {
  display: inline-block; padding: 4px 12px; border-radius: 999px;
  font-size: .72rem; font-weight: 700; letter-spacing: .6px; text-transform: uppercase;
}
.badge-gray  { background: #f0ece8; color: #7a6050; border: 1px solid rgba(122,96,80,.2); }
.badge-green { background: #e8f5e9; color: #2e7d32; border: 1px solid rgba(46,125,50,.25); }
.badge-red   { background: #ffeaea; color: var(--rouge); border: 1px solid rgba(177,34,42,.2); }
.badge-blue  { background: #e3f2fd; color: #1565c0; border: 1px solid rgba(21,101,192,.2); }

/* Row actions */
.row-btn-qr, .row-btn-delete {
  background: none; border: none; cursor: pointer;
  width: 32px; height: 32px; border-radius: 8px;
  display: inline-flex; align-items: center; justify-content: center;
  transition: all .18s; margin-left: 4px; text-decoration: none;
}
.row-btn-qr { color: #1565c0; }
.row-btn-qr:hover { background: rgba(21,101,192,.1); }
.row-btn-delete { color: var(--rouge); }
.row-btn-delete:hover { background: rgba(177,34,42,.1); }

@media (min-width: 769px) {
  .inv-toolbar { flex-direction: row; flex-wrap: wrap; align-items: center; }
  .inv-search-wrap { flex: 1 1 100%; min-width: 180px; width: 100%; }
  .inv-actions { flex: 1 1 auto; flex-direction: row; width: auto; min-width: 0; flex-shrink: 1; flex-wrap: nowrap; justify-content: space-between; gap: 10px; }
  .inv-filter-wrap { flex: 0 0 auto; }
  .btn-send, .btn-create, .btn-scan { white-space: nowrap; min-height: 44px; }
}
@media (max-width: 768px) {
  .inv-icon-action { width: auto; min-width: 0; height: 44px; min-height: 44px; padding: 0 14px; flex: 0 1 auto; border-radius: 999px; }
  .compact-action-label { display: inline; }
  .row-btn-qr, .row-btn-delete {
    width: 44px; height: 44px;
  }
}
.row-statut-select {
  padding: 5px 28px 5px 10px; border: 1.5px solid #e8ddd0;
  border-radius: 8px; font-size: .78rem; background: var(--creme);
  color: var(--noir); outline: none; cursor: pointer;
  margin-left: 4px;
}

/* Empty state */
.inv-empty-state {
  display: flex; flex-direction: column; align-items: center;
  gap: 16px; padding: 60px 20px; text-align: center;
}
.inv-empty-icon {
  width: 80px; height: 80px;
  background: rgba(132,89,54,.08); border: 2px dashed rgba(132,89,54,.2);
  border-radius: 50%; display: flex; align-items: center; justify-content: center;
  color: rgba(132,89,54,.4);
}
.inv-empty-state p { color: var(--brun); opacity: .7; margin: 0; }

/* Modal */
.modal-backdrop {
  position: fixed; inset: 0; z-index: 1000;
  background: rgba(26,16,8,.55);
  display: flex; align-items: center; justify-content: center;
  padding: 20px; animation: fadeIn .2s ease;
}
@keyframes fadeIn { from { opacity: 0; } to { opacity: 1; } }
.modal-box {
  width: 100%; max-width: 580px;
  max-height: calc(100vh - 40px); overflow-y: auto;
  animation: modalIn .3s cubic-bezier(.34,1.56,.64,1);
}
.modal-box-lg {
  width: 100%; max-width: 700px;
  max-height: calc(100vh - 40px); overflow-y: auto;
  animation: modalIn .3s cubic-bezier(.34,1.56,.64,1);
}
@keyframes modalIn {
  from { opacity: 0; transform: scale(.92) translateY(20px); }
  to   { opacity: 1; transform: scale(1) translateY(0); }
}
.modal-confirm { max-width: 480px; }
.confirm-text { font-size: .92rem; color: #555; line-height: 1.6; margin: 0 0 24px; }
.modal-actions { display: flex; gap: 12px; justify-content: flex-end; margin-top: 24px; }
.btn-cancel {
  padding: 12px 22px; background: none;
  border: 2px solid rgba(132,89,54,.2); border-radius: 12px;
  color: var(--brun); font-size: .88rem; font-weight: 700; cursor: pointer; transition: all .2s;
}
.btn-cancel:hover { border-color: var(--brun); background: rgba(132,89,54,.06); }
.modal-submit { width: auto; padding: 12px 28px; margin-top: 0; }
.form-error-msg {
  display: flex; align-items: center; gap: 8px;
  background: #ffeaea; border: 1.5px solid var(--rouge); border-radius: 12px;
  padding: 10px 14px; color: var(--rouge); font-size: .84rem; font-weight: 600;
  margin-top: 12px;
}

/* Add contacts modal */
.modal-search-wrap { position: relative; margin-bottom: 14px; display: flex; align-items: center; }
.modal-select-actions {
  display: flex; gap: 12px; align-items: center; margin-bottom: 14px; flex-wrap: wrap;
}
.btn-select-all {
  padding: 6px 14px; background: none;
  border: 1.5px solid rgba(132,89,54,.2); border-radius: 999px;
  font-size: .78rem; font-weight: 700; color: var(--brun);
  cursor: pointer; transition: all .2s;
}
.btn-select-all:hover { background: rgba(132,89,54,.08); }
.selection-count { font-size: .8rem; color: var(--rouge); font-weight: 700; margin-left: auto; }
.contacts-list {
  max-height: 380px; overflow-y: auto;
  border: 1.5px solid rgba(132,89,54,.12); border-radius: 14px;
  margin-bottom: 12px;
}
.contact-item {
  display: flex; align-items: center; gap: 12px;
  padding: 12px 16px; cursor: pointer;
  border-bottom: 1px solid rgba(132,89,54,.08);
  transition: background .18s;
}
.contact-item:last-child { border-bottom: none; }
.contact-item:hover:not(.already) { background: rgba(249,178,51,.07); }
.contact-item.selected { background: rgba(249,178,51,.12); }
.contact-item.already { opacity: .5; cursor: not-allowed; }
.contact-item input[type=checkbox] { width: 16px; height: 16px; flex-shrink: 0; cursor: pointer; }
.contact-name { font-weight: 700; font-size: .9rem; color: var(--noir); }
.contact-meta { font-size: .76rem; color: var(--brun); opacity: .7; margin-top: 2px; }
.already-label {
  margin-left: auto; font-size: .7rem; font-weight: 700;
  color: #2e7d32; background: #e8f5e9; padding: 3px 10px;
  border-radius: 999px;
}
.contacts-empty { text-align: center; padding: 30px; color: var(--brun); opacity: .6; }

/* Detail */
.detail-grid { display: grid; grid-template-columns: 1fr 1fr; gap: 16px; margin-bottom: 24px; }
.detail-item { display: flex; flex-direction: column; gap: 4px; }
.detail-label { font-size: .72rem; font-weight: 700; text-transform: uppercase; letter-spacing: .8px; color: var(--brun); opacity: .6; }
.detail-qr { text-align: center; margin-bottom: 24px; }
.qr-img { max-width: 200px; border: 1.5px solid rgba(132,89,54,.2); border-radius: 12px; margin: 0 auto 12px; display: block; }
.btn-dl-qr {
  display: inline-flex; align-items: center; gap: 8px;
  padding: 10px 20px; background: rgba(21,101,192,.1);
  color: #1565c0; border: 1.5px solid rgba(21,101,192,.3);
  border-radius: 999px; font-size: .84rem; font-weight: 700;
  text-decoration: none; transition: all .2s;
}
.btn-dl-qr:hover { background: #1565c0; color: #fff; }

@media (max-width: 640px) {
  .inv-stats-bar { gap: 16px; }
  .inv-requests-error { align-items: flex-start; flex-direction: column; }
  .profile-stats-card > .fb { grid-template-columns: 1fr !important; }
  .inv-toolbar { flex-direction: column; align-items: stretch; }
  .inv-actions { flex-direction: column; }
  .detail-grid { grid-template-columns: 1fr; }
}
</style>
