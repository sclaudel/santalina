import { useState } from 'react';
import { useAuth } from '../context/AuthContext';
import type { PdfSection } from '../utils/exportHelpPdf';

interface Section {
  id: string;
  icon: string;
  title: string;
  roles?: string[]; // si défini, section visible uniquement pour ces rôles
  content: React.ReactNode;
}

export function HelpPage() {
  const { user } = useAuth();
  const [openSection, setOpenSection] = useState<string | null>('calendrier');

  const role = user?.role ?? 'GUEST';
  const siteName = document.title || 'Santalina Plongée';

  const toggle = (id: string) => setOpenSection(prev => (prev === id ? null : id));

  const sections: Section[] = [
    // ── CALENDRIER ──────────────────────────────────────────────────────────
    {
      id: 'calendrier',
      icon: '📅',
      title: 'Consulter le calendrier',
      content: (
        <>
          <p>Le calendrier est la page principale de l'application. Il affiche tous les créneaux de plongée disponibles.</p>
          <h4>Changer de vue</h4>
          <ul>
            <li><strong>Jour</strong> — affiche tous les créneaux d'une journée sur une grille horaire.</li>
            <li><strong>Semaine</strong> — affiche 7 colonnes côte à côte, une par jour.</li>
            <li><strong>Mois</strong> — vue mensuelle avec un résumé des créneaux par jour.</li>
          </ul>
          <p>Utilisez les boutons <strong>◀ ▶</strong> pour naviguer d'une période à l'autre, ou cliquez sur un jour dans le mini-calendrier (barre latérale à gauche) pour aller directement à cette date.</p>
          <h4>Ouvrir les détails d'un créneau</h4>
          <p>Cliquez sur un bloc de créneau pour afficher le panneau de détails : horaires, nombre de plongeurs inscrits, directeur de plongée, etc.</p>
          <p>Sur ordinateur, survolez un créneau pour afficher son infobulle, ou cliquez/appuyez dessus pour ouvrir ses détails. Les utilisateurs connectés ayant le rôle <strong>Administrateur</strong> ou <strong>Directeur de plongée</strong> y voient aussi l'e-mail et le téléphone renseignés dans le profil du créateur. Les coordonnées absentes ne sont pas affichées ; les visiteurs non connectés et les comptes Plongeur n'y ont pas accès.</p>
        </>
      ),
    },

    // ── CRÉER UN CRÉNEAU ─────────────────────────────────────────────────────
    {
      id: 'creer-creneau',
      icon: '➕',
      title: 'Créer un créneau',
      roles: ['ADMIN', 'DIVE_DIRECTOR'],
      content: (
        <>
          <p>La création de créneaux est réservée aux <strong>administrateurs</strong> et aux <strong>directeurs de plongée</strong>. Certains types de créneaux et clubs peuvent être réservés à une liste d'utilisateurs autorisés.</p>

          <h4>Bouton « + Nouveau créneau » (toutes les vues)</h4>
          <ol>
            <li>Cliquez sur le bouton <strong>+ Nouveau créneau</strong> en haut à droite du calendrier (visible quelle que soit la vue active).</li>
            <li>Remplissez le formulaire : <strong>date</strong>, heure de début, heure de fin, titre (optionnel), type de plongée, club, nombre de plongeurs, notes.</li>
            <li>La date est préremplie avec la date sélectionnée dans le calendrier, mais vous pouvez la modifier directement dans le formulaire.</li>
            <li>Cliquez sur <strong>Créer</strong>.</li>
          </ol>

          <h4>Depuis la vue Jour</h4>
          <ol>
            <li>Survolez (sur ordinateur) ou appuyez (mobile) sur la <strong>grille horaire</strong> à l'heure souhaitée.</li>
            <li>Cliquez sur le bouton <strong>+</strong> qui apparaît sur la plage horaire ciblée — l'heure de début est préremplie automatiquement.</li>
            <li>Si la journée est entièrement vide, un bouton <strong>+ Créer le premier créneau</strong> apparaît également au centre de la vue.</li>
          </ol>

          <h4>Depuis la vue Semaine</h4>
          <ol>
            <li>Survolez (sur ordinateur) ou appuyez (mobile) sur une <strong>cellule horaire</strong> dans la colonne du jour souhaité.</li>
            <li>Cliquez sur le bouton <strong>+</strong> qui apparaît — la date et l'heure de début sont préremplies.</li>
          </ol>

          <h4>Depuis la vue Mois</h4>
          <ol>
            <li>Survolez (sur ordinateur uniquement) ou appuyez sur une cellule de jour.</li>
            <li>Cliquez sur le bouton <strong>+</strong> qui apparaît en bas à droite de la cellule.</li>
          </ol>

          {role === 'ADMIN' && (
            <>
              <h4>👤 Créer un créneau pour le compte d'un autre DP (administrateurs)</h4>
              <p>En tant qu'administrateur, vous pouvez créer un créneau qui sera attribué à un autre directeur de plongée. Cela est utile pour pré-créer les créneaux de DP externes ou migrer des créneaux depuis une autre application.</p>
              <ol>
                <li>Ouvrez le formulaire de création de créneau.</li>
                <li>En bas du formulaire, le champ <strong>Créer pour le compte de…</strong> affiche la liste des directeurs de plongée actifs.</li>
                <li>Sélectionnez le DP pour qui créer le créneau. Laissez sur <em>Moi-même</em> pour créer un créneau en votre propre nom.</li>
                <li>Validez normalement — le créneau apparaît avec le nom du DP sélectionné comme créateur.</li>
              </ol>
            </>
          )}

          <div className="help-tip">💡 La date proposée dans le formulaire correspond à votre sélection dans le calendrier. Vous pouvez la modifier avant de valider pour créer un créneau à une autre date.</div>
        </>
      ),
    },

    // ── MODIFIER UN CRÉNEAU ──────────────────────────────────────────────────
    {
      id: 'modifier-creneau',
      icon: '✏️',
      title: 'Modifier un créneau',
      roles: ['ADMIN', 'DIVE_DIRECTOR'],
      content: (
        <>
          <p>Après création, il est possible de modifier toutes les informations d'un créneau, y compris sa date, ses horaires (déplacement) et sa capacité.</p>
          <ol>
            <li>Cliquez sur le créneau pour ouvrir le panneau de détails.</li>
            <li>Cliquez sur l'icône <strong>✏️</strong> à côté du titre du créneau.</li>
            <li>Modifiez la <strong>date</strong>, l'<strong>heure de début</strong>, l'<strong>heure de fin</strong>, le <strong>nombre de places</strong>, le titre, le type, le club ou les notes.</li>
            <li>Cliquez sur <strong>Enregistrer</strong>.</li>
          </ol>
          <div className="help-tip">💡 Le déplacement d'un créneau respecte les mêmes règles que la création : il est impossible de choisir une date passée, et la capacité de la plage horaire cible est vérifiée automatiquement.</div>
        </>
      ),
    },

    // ── SUPPRIMER UN CRÉNEAU ─────────────────────────────────────────────────
    {
      id: 'supprimer-creneau',
      icon: '🗑️',
      title: 'Supprimer un créneau',
      roles: ['ADMIN', 'DIVE_DIRECTOR'],
      content: (
        <>
          <p>La suppression d'un créneau est définitive et supprime également tous les plongeurs inscrits.</p>
          <ol>
            <li>Cliquez sur le créneau pour ouvrir le panneau de détails.</li>
            <li>Faites défiler vers le bas et cliquez sur <strong>🗑 Supprimer le créneau</strong>.</li>
            <li>Une fenêtre de confirmation vous est présentée avant la suppression définitive.</li>
            <li>Cliquez sur <strong>OK</strong> pour confirmer. La suppression est immédiate.</li>
          </ol>
          <div className="help-warning">⚠️ Cette action est irréversible. Tous les plongeurs inscrits sur ce créneau seront également supprimés.</div>
        </>
      ),
    },

    // ── AJOUTER UN PLONGEUR ──────────────────────────────────────────────────
    {
      id: 'ajouter-plongeur',
      icon: '🤿',
      title: 'Ajouter un plongeur à un créneau',
      roles: ['ADMIN', 'DIVE_DIRECTOR'],
      content: (
        <>
          <p>Seuls les <strong>administrateurs</strong> et les <strong>directeurs de plongée</strong> peuvent inscrire des plongeurs.</p>
          <ol>
            <li>Cliquez sur le créneau pour ouvrir le panneau de détails.</li>
            <li>Cliquez sur <strong>+ Ajouter un plongeur</strong>.</li>
            <li>
              <strong>Option 1 — Utilisateur existant :</strong> tapez son nom dans le champ de recherche et sélectionnez-le. Son prénom, nom et niveau seront préremplis.
            </li>
            <li>
              <strong>Option 2 — Saisie manuelle :</strong> renseignez directement le prénom, le nom et le niveau de certification.
            </li>
            <li>Cliquez sur <strong>Ajouter</strong>.</li>
          </ol>
          <div className="help-tip">💡 Le nombre de plongeurs inscrits est limité par la capacité du créneau (nombre de places). Quand il est atteint, le bouton d'ajout disparaît.</div>
        </>
      ),
    },

    // ── DIRECTEUR DE PLONGÉE ─────────────────────────────────────────────────
    {
      id: 'directeur',
      icon: '🎖️',
      title: 'Désigner un directeur de plongée',
      roles: ['ADMIN', 'DIVE_DIRECTOR'],
      content: (
        <>
          <p>Chaque créneau peut avoir <strong>un seul directeur de plongée</strong>. Il est identifié par le badge 🎖️ dans la liste des plongeurs.</p>
          <h4>Lors de l'ajout d'un plongeur</h4>
          <ol>
            <li>Dans le formulaire d'ajout, cochez <strong>🎖 Directeur de plongée sur ce créneau</strong>.</li>
            <li>Renseignez son <strong>email</strong> et son <strong>téléphone</strong> (obligatoires pour le directeur).</li>
            <li>Renseignez optionnellement son <strong>N° de licence</strong>. Si le directeur est sélectionné depuis la recherche d'utilisateurs, son numéro de licence est prérempli automatiquement depuis son profil.</li>
            <li>Cliquez sur <strong>Ajouter</strong>.</li>
          </ol>
          <h4>Sur un plongeur déjà inscrit</h4>
          <ol>
            <li>Dans la liste des plongeurs, cliquez sur l'icône ✏️ à côté du nom.</li>
            <li>Cochez <strong>Directeur de plongée</strong> et renseignez les coordonnées.</li>
            <li>Cliquez sur <strong>Enregistrer</strong>.</li>
          </ol>
          <h4>S'auto-assigner comme directeur (depuis le calendrier)</h4>
          <p>
            Si un créneau n'a pas encore de directeur de plongée, tout directeur de plongée peut
            s'y désigner directement depuis le panneau de détails du créneau.
          </p>
          <ol>
            <li>Ouvrez le créneau (il doit être <strong>sans directeur</strong> actuellement).</li>
            <li>Cliquez sur le bouton <strong>🤿 M'assigner comme DP sur ce créneau</strong>.</li>
            <li>Vos informations de profil (prénom, nom, email, téléphone, n° de licence) sont utilisées automatiquement.</li>
            <li>Une fois assigné, vous pouvez <strong>configurer les inscriptions libres</strong> et gérer les plongeurs du créneau.</li>
          </ol>
          <div className="help-tip">💡 Ce bouton n'est visible que si le créneau n'a pas encore de DP. Il apparaît indépendamment de l'état des inscriptions libres. Votre <strong>numéro de téléphone</strong> est repris directement depuis <strong>Mon profil</strong> — assurez-vous qu'il est bien renseigné avant de vous assigner.</div>
          <div className="help-tip">💡 Les coordonnées du directeur (email, téléphone, N° de licence) sont exportées dans la fiche de sécurité Excel. La licence s'affiche sur la même ligne que le nom et le niveau : ex. <code>DUPONT Jean - MF2 - 12345678A</code>.</div>
        </>
      ),
    },

    // ── SUPPRIMER UN PLONGEUR ────────────────────────────────────────────────
    {
      id: 'supprimer-plongeur',
      icon: '❌',
      title: 'Retirer un plongeur d\'un créneau',
      roles: ['ADMIN', 'DIVE_DIRECTOR'],
      content: (
        <>
          <ol>
            <li>Cliquez sur le créneau pour ouvrir le panneau de détails.</li>
            <li>Dans la liste des plongeurs, survolez (sur ordinateur uniquement) ou appuyez (mobile) sur le nom du plongeur.</li>
            <li>Cliquez sur la croix <strong>✕</strong> à droite de son nom.</li>
          </ol>
          <p>La place est immédiatement libérée.</p>
        </>
      ),
    },

    // ── EXPORTER FICHE SÉCURITÉ ──────────────────────────────────────────────
    {
      id: 'export-fiche',
      icon: '📊',
      title: 'Exporter la fiche de sécurité',
      roles: ['ADMIN', 'DIVE_DIRECTOR'],
      content: (
        <>
          <p>Une <strong>fiche de sécurité Excel</strong> peut être générée pour chaque créneau. Elle récapitule les plongeurs inscrits et les informations du directeur de plongée.</p>
          <ol>
            <li>Cliquez sur le créneau pour ouvrir le panneau de détails.</li>
            <li>Cliquez sur le bouton d'export (libellé variable selon la situation) :</li>
          </ol>
          <ul>
            <li><strong>📊 Exporter fiche de sécurité (Excel)</strong> — aucune palanquée définie : exporte une fiche simple avec la liste des plongeurs inscrits.</li>
            <li><strong>📥 Exporter fiche de sécurité avec palanquées (Excel)</strong> — des palanquées sont organisées sur une seule plongée : exporte une fiche avec les palanquées.</li>
            <li><strong>📥 Télécharger N fiches de sécurité (ZIP)</strong> — plusieurs plongées distinctes avec des palanquées : télécharge une archive <em>.zip</em> contenant un fichier Excel par plongée. Compatible mobile.</li>
          </ul>
          <div className="help-tip">💡 Sur mobile, les navigateurs bloquent généralement les téléchargements multiples. C'est pourquoi les N fiches sont regroupées dans un fichier ZIP unique que vous pouvez dézipper pour accéder aux fichiers Excel.</div>
          <h4>Contenu de la fiche</h4>
          <ul>
            <li><strong>Cellule B4</strong> — Date, club et informations du directeur sur une seule ligne : <code>NOM Prénom - Niveau - N°Licence</code> (la licence n'apparaît que si elle est renseignée).</li>
            <li><strong>Colonnes A–C</strong> — Nom, prénom et niveau de certification de chaque plongeur.</li>
            <li><strong>Colonne D</strong> — Aptitudes du plongeur si elles ont été renseignées dans l'organisation des palanquées (ex : PE20, PA40, GP…).</li>
            <li><strong>Colonne E</strong> — Fonction du plongeur dans la palanquée si elle a été attribuée (ex : E1, E2, E3…).</li>
            <li>Si des palanquées sont organisées, chaque palanquée est présentée dans un tableau séparé, sinon tous les plongeurs apparaissent dans un tableau unique.</li>
          </ul>
          <div className="help-tip">💡 Pour que la licence du DP apparaisse dans l'export, elle doit être saisie dans son profil utilisateur ou directement dans le formulaire DP sur le créneau.</div>

          <h4>Exporter la liste en CSV</h4>
          <p>Un export CSV de la liste des plongeurs est également disponible depuis le panneau de détails du créneau.</p>
          <ol>
            <li>Cliquez sur le créneau pour ouvrir le panneau de détails.</li>
            <li>Cliquez sur <strong>📥 Télécharger liste CSV</strong>.</li>
            <li>Le fichier <code>.csv</code> est téléchargé automatiquement (encodage UTF-8, séparateur <code>;</code>).</li>
          </ol>
          <h4>Contenu du CSV</h4>
          <ul>
            <li><strong>Nom</strong> — nom de famille en majuscules.</li>
            <li><strong>Prénom</strong> — prénom du plongeur.</li>
            <li><strong>Niveau</strong> — niveau de certification.</li>
            <li><strong>Email</strong> — adresse e-mail si renseignée.</li>
            <li><strong>Directeur de plongée</strong> — « Oui » si le plongeur est le directeur du créneau.</li>
            <li><strong>Club</strong> — club d'appartenance repris depuis le profil du plongeur lors de l'inscription libre (vide si le plongeur a été ajouté manuellement par un DP).</li>
            <li><strong>Date certificat médical</strong> — date fournie lors de l'inscription libre (vide si le plongeur a été ajouté manuellement par un DP).</li>
            <li><strong>Commentaire</strong> — commentaire laissé par le plongeur lors de l'inscription libre (vide si ajout manuel).</li>
          </ul>
        </>
      ),
    },

    // ── ORGANISATION DES PALANQUÉES ──────────────────────────────────────────
    {
      id: 'palanquees',
      icon: '🫧',
      title: 'Organiser les palanquées',
      roles: ['ADMIN', 'DIVE_DIRECTOR'],
      content: (
        <>
          <p>La page d'organisation des palanquées permet de répartir les plongeurs inscrits sur un créneau en groupes de plongée, par glisser-déposer.</p>
          <h4>Accéder à la page</h4>
          <ol>
            <li>Cliquez sur un créneau pour ouvrir le panneau de détails.</li>
            <li>Cliquez sur <strong>🫧 Organiser les palanquées</strong>.</li>
          </ol>
          <h4>Répartir les plongeurs</h4>
          <ul>
            <li>Les plongeurs non affectés apparaissent dans la zone <strong>Non assignés</strong>.</li>
            <li><strong>Glissez-déposez</strong> une fiche plongeur vers une palanquée existante ou vers <strong>+ Nouvelle palanquée</strong> pour créer un nouveau groupe.</li>
            <li>Pour retirer un plongeur d'une palanquée, glissez-le vers la zone <strong>Non assignés</strong>.</li>
          </ul>
          <h4>Sur mobile</h4>
          <ul>
            <li>Appuyez sur une fiche plongeur pour la sélectionner.</li>
            <li>Des boutons apparaissent en bas de l'écran : choisissez une palanquée (P1, P2…) pour y affecter le plongeur, ou appuyez sur <strong>📋 Non assignés</strong> pour le retirer de sa palanquée.</li>
          </ul>
          <h4>Modifier le niveau d'un plongeur</h4>
          <ul>
            <li><strong>Double-cliquez</strong> sur le niveau affiché sur la fiche (ex : MF1) pour ouvrir un menu déroulant et le modifier.</li>
          </ul>
          <h4>Renseigner les aptitudes d'un plongeur</h4>
          <ul>
            <li><strong>Double-cliquez</strong> sur la zone aptitudes (sous le niveau, affichée en grisé « aptitudes » si vide) pour ouvrir un menu déroulant.</li>
            <li>Sélectionnez parmi : <strong>PE12, PE20, PE40, PE60, PA12, PA20, PA40, PA60, E1, E2, E3, E4, GP</strong>.</li>
            <li>Choisissez <strong>— aucune —</strong> pour effacer l'aptitude.</li>
            <li>Les aptitudes saisies ici apparaissent dans la <strong>colonne D</strong> de la fiche de sécurité Excel exportée.</li>
            <li>En mode <strong>plongées multiples</strong>, les aptitudes modifiées depuis l'onglet d'une plongée spécifique sont <strong>propres à cette plongée</strong> et apparaissent dans sa fiche de sécurité. Les aptitudes modifiées depuis le pool (plongeurs non assignés) mettent à jour les aptitudes globales du plongeur.</li>
          </ul>
          <h4>Attribuer une fonction à un plongeur</h4>
          <ul>
            <li>Chaque plongeur dans une palanquée peut se voir attribuer une fonction (ex : E1, E2, E3…).</li>
            <li>Pour modifier la fonction, <strong>cliquez sur l'icône crayon</strong> à côté du plongeur.</li>
            <li>Sélectionnez la fonction appropriée dans le menu déroulant, ou laissez vide si aucune fonction.</li>
            <li>La fonction s'affiche sous le nom du plongeur dans la vignette (carte) du plongeur.</li>
            <li>La fonction saisie ici apparaît dans la <strong>colonne E</strong> de la fiche de sécurité Excel exportée.</li>
            <li>Les fonctions disponibles sont gérées dans la <strong>console d'administration</strong> (onglet Catalogue → Fonctions dans les palanquées).</li>
          </ul>
          <h4>Définir la profondeur et le temps d'une palanquée</h4>
          <ul>
            <li>Dans l'en-tête de chaque colonne palanquée, deux menus déroulants compacts sont affichés : <strong>Prof. ▾</strong> et <strong>Temps ▾</strong>.</li>
            <li>Cliquez sur <strong>Prof. ▾</strong> pour choisir la profondeur maximale : 6 m, 12 m, 20 m, 30 m, 40 m, 50 m ou 60 m.</li>
            <li>Cliquez sur <strong>Temps ▾</strong> pour choisir la durée maximale : de 10' à 240' par pas de 10 minutes.</li>
            <li>Ces valeurs sont exportées dans la fiche de sécurité Excel, dans les cellules <strong>Profondeur max</strong> et <strong>Temps max</strong> de chaque groupe de plongeurs.</li>
          </ul>
          <h4>Remettre un plongeur en liste d'attente</h4>
          <ul>
            <li>Lorsque les <strong>inscriptions sont ouvertes</strong> sur le créneau, un bouton <strong>Remettre en liste d'attente</strong> apparaît en bas de chaque fiche plongeur (hors directeur de plongée assigné).</li>
            <li>Cliquez sur ce bouton pour annuler la place du plongeur et le replacer en liste d'attente : une confirmation est demandée avant l'action.</li>
            <li>Ce bouton est <strong>masqué automatiquement</strong> lorsque les inscriptions sont fermées ou pas encore ouvertes sur le créneau.</li>
          </ul>
          <h4>Alignement des palanquées</h4>
          <ul>
            <li>Les colonnes de palanquées sont automatiquement alignées en grille pour une présentation claire et organisée.</li>
            <li>Chaque palanquée occupe une colonne dédiée, permettant une vue d'ensemble optimale même avec de nombreux groupes.</li>
          </ul>
          <div className="help-tip">💡 Les modifications de niveau, aptitudes, profondeur et temps sont enregistrées immédiatement sur le serveur.</div>
        </>
      ),
    },

    // ── PLONGÉES MULTIPLES ────────────────────────────────────────────────────
    {
      id: 'plongees-multiples',
      icon: '🤿',
      title: 'Plongées multiples par créneau',
      roles: ['ADMIN', 'DIVE_DIRECTOR'],
      content: (
        <>
          <p>Il est possible de découper un créneau en <strong>plusieurs plongées distinctes</strong> (ex. matin / après-midi). Chaque palanquée peut être rattachée à une plongée spécifique, et le tableau de bord peut être filtré par plongée.</p>
          <h4>Créer des plongées</h4>
          <ol>
            <li>Ouvrez la page <strong>🫧 Organisation des palanquées</strong> d'un créneau.</li>
            <li>Cliquez sur <strong>+ Organiser en plusieurs plongées</strong> (si aucune plongée n'existe encore) ou sur <strong>+ Plongée</strong> pour ajouter une plongée supplémentaire.</li>
            <li>Lors de la création de la <strong>première plongée</strong>, toutes les palanquées déjà organisées lui sont automatiquement assignées.</li>
            <li>Chaque plongée créée apparaît sous forme d'onglet au-dessus du tableau (<strong>Plongée 1 / Plongée 2 / …</strong>).</li>
          </ol>
          <h4>Filtrer le tableau par plongée</h4>
          <ul>
            <li>Cliquez sur un onglet de plongée pour n'afficher que les palanquées qui lui sont rattachées.</li>
            <li>Chaque onglet indique le nombre de plongeurs assignés (ex. <strong>4/8</strong>) et affiche un badge <strong>⚠️</strong> si des plongeurs inscrits ne sont pas encore dans une palanquée de cette plongée.</li>
          </ul>
          <h4>Rattacher une palanquée à une plongée</h4>
          <ul>
            <li>Lorsqu'au moins une plongée existe, un sélecteur <strong>Plongée ▾</strong> apparaît dans l'en-tête de chaque colonne palanquée.</li>
            <li>Sélectionnez la plongée souhaitée (ou <em>— aucune —</em> pour ne pas associer la palanquée à une plongée particulière).</li>
            <li>Les palanquées sans plongée associée n'apparaissent dans aucun onglet — elles sont masquées jusqu'à être rattachées.</li>
          </ul>
          <h4>Supprimer une plongée</h4>
          <ul>
            <li>Cliquez sur le <strong>✕</strong> affiché à droite du nom de la plongée dans son onglet.</li>
            <li><strong>Dans tous les cas</strong> : les palanquées liées à cette plongée sont <strong>désassociées mais conservées</strong> (elles ne sont pas supprimées).</li>
            <li><strong>Si c'est la dernière plongée</strong> : le créneau revient en mode plongée unique et les palanquées redeviennent des palanquées simples. Si un plongeur figurait dans plusieurs palanquées, les doublons sont supprimés automatiquement.</li>
            <li>Dans tous les cas, les plongeurs restent inscrits sur le créneau.</li>
          </ul>
          <h4>Renseigner l'horaire d'une plongée</h4>
          <ul>
            <li>Lorsqu'un onglet de plongée est actif, une barre <strong>🕐 Horaire</strong> apparaît sous les onglets avec deux champs de saisie : <strong>Début</strong> et <strong>Fin</strong>.</li>
            <li>Ces champs sont <strong>prérenseignés avec les horaires du créneau</strong> lors de la création d'une plongée. Vous pouvez les ajuster librement.</li>
            <li>Saisissez l'heure de début et de fin de la plongée — la sauvegarde est immédiate.</li>
            <li>Ces horaires remplacent les horaires généraux du créneau dans la fiche de sécurité Excel exportée pour cette plongée.</li>
          </ul>
          <h4>Aptitudes par plongée</h4>
          <ul>
            <li>En activant un onglet de plongée, les aptitudes modifiées depuis le tableau (double-clic sur la zone aptitudes) sont <strong>enregistrées spécifiquement pour cette plongée</strong>.</li>
            <li>Ces aptitudes spécifiques apparaissent dans la fiche de sécurité Excel exportée pour cette plongée uniquement.</li>
            <li>Un même plongeur peut ainsi avoir des aptitudes différentes selon la plongée (ex. PE40 le matin, PA40 l'après-midi).</li>
          </ul>
          <h4>Export Excel par plongée</h4>
          <ul>
            <li>Cliquez sur le bouton <strong>📥</strong> à droite du nom d'un onglet de plongée pour exporter la <strong>fiche de sécurité de cette plongée</strong> (palanquées, horaires et aptitudes spécifiques).</li>
            <li>Sur l'onglet <strong>Toutes</strong>, le bouton <strong>📥 Liste globale</strong> exporte la <strong>liste complète des inscrits</strong> du créneau sans organisation en palanquées.</li>
          </ul>
          <div className="help-tip">💡 Cette fonctionnalité est entièrement optionnelle. Un créneau sans plongée définie fonctionne exactement comme avant.</div>
        </>
      ),
    },

    // ── MAIL D'ORGANISATION ───────────────────────────────────────────────────
    {
      id: 'mail-organisation',
      icon: '📧',
      title: 'Mail d\'organisation',
      roles: ['ADMIN', 'DIVE_DIRECTOR'],
      content: (
        <>
          <p>Depuis la page Organisation des palanquées, vous pouvez envoyer un email groupé à tous les plongeurs inscrits sur le créneau.</p>
          <h4>Envoyer le mail</h4>
          <ol>
            <li>Ouvrez la page Palanquées d'un créneau.</li>
            <li>Cliquez sur <strong>📧 Mail d'organisation</strong>.</li>
            <li>Vérifiez ou modifiez l'objet et le corps du mail.</li>
            <li>Si des plongeurs n'ont pas d'email enregistré, un champ de saisie manuel s'affiche pour chacun d'eux — il reste visible jusqu'au clic sur Envoyer.</li>
            <li>(Optionnel) Joignez un fichier via le champ <strong>Pièce jointe</strong> — taille max. 3 Mo.</li>
            <li>Cliquez sur <strong>📧 Envoyer</strong>.</li>
          </ol>
          <h4>Pièce jointe</h4>
          <ul>
            <li>Tout type de fichier est accepté (PDF, image, tableur…) dans la limite de 3 Mo.</li>
            <li>Le fichier est joint à chaque email envoyé aux plongeurs ainsi qu'à la copie du DP.</li>
          </ul>
          <h4>Destinataires</h4>
          <ul>
            <li>Les plongeurs inscrits sont en CCI (BCC) — ils ne voient pas les adresses des autres.</li>
            <li>Vous (le directeur de plongée) êtes en CC.</li>
            <li>Le champ <strong>Reply-To</strong> pointe vers votre email : les réponses vous sont adressées directement.</li>
          </ul>
          <h4>Variables</h4>
          <p>Le corps du mail peut contenir des variables remplacées automatiquement :</p>
          <ul>
            <li><code>{'{siteName}'}</code> — nom du site de plongée</li>
            <li><code>{'{slotDate}'}</code> — date du créneau</li>
            <li><code>{'{startTime}'}</code> / <code>{'{endTime}'}</code> — horaires</li>
            <li><code>{'{slotTitle}'}</code> — titre du créneau (si renseigné)</li>
            <li><code>{'{dpName}'}</code> — votre nom</li>
            <li><code>{'{dpEmail}'}</code> — votre email</li>
            <li><code>{'{dpPhone}'}</code> — votre téléphone</li>
          </ul>
          <h4>Personnaliser le modèle par défaut</h4>
          <p>Deux niveaux de personnalisation sont disponibles :</p>
          <ul>
            <li><strong>Modèle personnel</strong> — enregistrez votre propre modèle dans <strong>Mon profil → 📧 Modèle d'e-mail d'organisation</strong>. Il sera pré-chargé à chaque ouverture de l'éditeur et prend le dessus sur le modèle par défaut.</li>
            <li><strong>Modèle par défaut du site</strong> — un administrateur peut définir un modèle commun à tous les DP dans <strong>Admin → Référentiels → 📧 Modèle d'e-mail d'organisation par défaut</strong>. Il s'applique pour tout DP qui n'a pas encore défini son propre modèle.</li>
          </ul>
          <div className="help-tip">💡 L'éditeur WYSIWYG supporte le gras, l'italique, le souligné, les titres H2/H3, les listes à puces et numérotées.</div>
        </>
      ),
    },

    // ── ORGANISATION LIBRE (BETA) ─────────────────────────────────────────────
    {
      id: 'organisation-libre',
      icon: '🧩',
      title: 'Organisation libre (bêta)',
      roles: ['ADMIN', 'DIVE_DIRECTOR'],
      content: (
        <>
          <div className="help-warning">
            ⚠️ Cette fonctionnalité est en <strong>version bêta</strong>. Elle est fonctionnelle mais peut encore évoluer. N'hésitez pas à signaler tout comportement inattendu.
          </div>
          <p>
            L'<strong>Organisation libre</strong> permet de créer des sessions d'organisation de palanquées
            <strong> sans rattachement à un créneau du calendrier</strong>. C'est utile pour préparer une
            sortie en dehors du calendrier de la plateforme, ou pour organiser des plongeurs à la demande.
          </p>
          <h4>Accéder aux organisations libres</h4>
          <ol>
            <li>Cliquez sur votre nom dans la barre de navigation → <strong>👤 Mon profil</strong>.</li>
            <li>Faites défiler jusqu'à la section <strong>🧩 Organisations libres</strong>.</li>
          </ol>
          <h4>Créer une organisation</h4>
          <ol>
            <li>Cliquez sur <strong>+ Nouvelle organisation</strong>.</li>
            <li>Renseignez une <strong>date</strong> et une <strong>heure de début</strong> (obligatoires) et un <strong>libellé</strong> optionnel.</li>
            <li>Cliquez sur <strong>💾 Créer</strong>.</li>
            <li>Cliquez sur <strong>🧩 Ouvrir</strong> pour accéder à la vue d'organisation.</li>
          </ol>
          <h4>Copier une organisation existante</h4>
          <p>Le bouton <strong>📋</strong> (copier) à côté d'une organisation permet de la dupliquer vers une nouvelle date en conservant tous les plongeurs et les palanquées.</p>
          <h4>Organiser les palanquées</h4>
          <p>La vue d'organisation libre fonctionne comme la page d'organisation des palanquées d'un créneau classique :</p>
          <ul>
            <li>Ajoutez des plongeurs via le formulaire en haut de la page (recherche utilisateur existant ou saisie manuelle).</li>
            <li><strong>Sur ordinateur</strong> — glissez-déposez les fiches plongeur entre la zone <strong>Non assignés</strong> et les palanquées.</li>
            <li><strong>Sur mobile</strong> — appuyez sur une fiche pour la sélectionner, puis utilisez la barre d'action en bas de l'écran pour choisir la destination (palanquée ou non assignés).</li>
            <li>Créez de nouvelles palanquées avec <strong>+ Palanquée</strong>.</li>
            <li>Définissez la profondeur et la durée de chaque palanquée via les menus déroulants dans l'en-tête de colonne.</li>
          </ul>
          <h4>Plongées multiples</h4>
          <p>Comme pour les créneaux classiques, il est possible d'organiser une session libre en <strong>plusieurs plongées</strong> (matin / après-midi…) via le bouton <strong>+ Organiser en plusieurs plongées</strong>.</p>
          <p>Lorsque vous organisez en plusieurs plongées :</p>
          <ul>
            <li>Lors de la création de la <strong>première plongée</strong>, toutes les palanquées déjà organisées lui sont automatiquement assignées.</li>
            <li>Chaque plongée a sa propre organisation de palanquées.</li>
            <li>Supprimer une plongée <strong>désassocie</strong> les palanquées qui lui étaient rattachées (elles sont conservées, pas supprimées).</li>
            <li>Supprimer la dernière plongée conserve les palanquées existantes et revient en mode plongée unique.</li>
          </ul>
          <h4>Exports</h4>
          <ul>
            <li><strong>📋 Liste CSV</strong> — exporte la liste des plongeurs inscrits.</li>
            <li><strong>📥 Fiche sécurité (Excel)</strong> — exporte la fiche de sécurité avec ou sans palanquées selon l'organisation.</li>
          </ul>
          <h4>Limites</h4>
          <ul>
            <li>Maximum <strong>15 organisations libres</strong> par directeur de plongée.</li>
            <li>Les organisations libres ne sont <strong>pas visibles dans le calendrier</strong> et ne gèrent pas d'inscriptions libres pour les plongeurs.</li>
          </ul>
          <h4>Partager une organisation</h4>
          <p>
            Un directeur de plongée peut <strong>partager</strong> une de ses organisations libres avec d'autres
            directeurs de plongée de la plateforme.
          </p>
          <ol>
            <li>Dans la liste de vos organisations, cliquez sur le bouton <strong>🔗</strong> à côté d'une organisation.</li>
            <li>Dans le panneau qui s'ouvre, saisissez le <strong>nom ou l'e-mail</strong> d'un autre directeur de plongée.</li>
            <li>Choisissez le niveau d'accès : <strong>Lecture</strong> (consultation uniquement) ou <strong>Écriture</strong> (ajout/modification de plongeurs et palanquées).</li>
            <li>Cliquez sur <strong>+ Partager</strong>. Le destinataire voit la session dans sa section « Partagées avec moi ».</li>
          </ol>
          <p>Notes importantes :</p>
          <ul>
            <li>Seul le <strong>propriétaire</strong> peut modifier les métadonnées de la session (date, heure, libellé), gérer les partages ou supprimer la session.</li>
            <li>Les accès <strong>WRITE</strong> permettent d'ajouter/modifier/supprimer des plongeurs, plongées et palanquées.</li>
            <li>Les accès <strong>READ</strong> permettent uniquement de consulter l'organisation.</li>
            <li>Les sessions partagées <strong>ne comptent pas</strong> dans le quota de 15 du destinataire.</li>
            <li>Le destinataire peut <strong>quitter</strong> une session partagée via le bouton « Quitter » dans la section « Partagées avec moi ».</li>
          </ul>
        </>
      ),
    },

    // ── AJOUTER À L'AGENDA ────────────────────────────────────────────────────
    {
      id: 'agenda',
      icon: '📅',
      title: 'Ajouter un créneau à mon agenda',
      content: (
        <>
          <p>
            Chaque créneau peut être ajouté directement à votre application de calendrier personnel
            (Google Agenda, Apple Calendrier, Outlook…) au format <strong>.ics</strong>.
          </p>

          <h4>Depuis la vue calendrier</h4>
          <ol>
            <li>Connectez-vous à votre compte.</li>
            <li>Cliquez sur un créneau pour ouvrir le panneau de détails.</li>
            <li>Dans l'en-tête du panneau, cliquez sur l'icône <strong>📅</strong> (à côté du lien 🔗 et du bouton de fermeture ✕).</li>
            <li>Un fichier <code>.ics</code> est téléchargé automatiquement.</li>
            <li>Ouvrez-le : votre application de calendrier l'importe automatiquement.</li>
          </ol>

          <h4>Depuis la page Organisation des palanquées (DP)</h4>
          <ol>
            <li>Ouvrez la page <strong>🤿 Organisation des palanquées</strong> du créneau.</li>
            <li>Cliquez sur <strong>📅 Agenda</strong> dans la barre d'actions en haut.</li>
          </ol>

          <h4>Contenu de l'événement</h4>
          <ul>
            <li><strong>Titre</strong> — intitulé du créneau (ou « Plongée » s'il n'a pas de titre).</li>
            <li><strong>Date / heure</strong> — horaires exacts du créneau, fuseau <code>Europe/Paris</code>.</li>
            <li><strong>Lieu</strong> — club organisateur si renseigné.</li>
            <li><strong>Description</strong> — notes du créneau si saisies.</li>
          </ul>

          <div className="help-tip">
            💡 Le fichier .ics est compatible avec tous les calendriers standards : Google Agenda,
            Apple Calendrier, Microsoft Outlook, Thunderbird et tout client supportant le format iCalendar (RFC 5545).
          </div>
          <div className="help-tip">
            💡 Cette icône est accessible à tous les utilisateurs connectés (plongeur, directeur de plongée, administrateur).
          </div>
        </>
      ),
    },

    // ── INSCRIPTION LIBRE ─────────────────────────────────────────────────────
    {
      id: 'inscription-libre',
      icon: '📋',
      title: 'Inscription libre sur un créneau',
      content: (
        <>
          <p>
            Lorsqu'un directeur de plongée a <strong>activé les inscriptions libres</strong> sur un créneau,
            tout plongeur inscrit sur la plateforme peut soumettre une demande d'inscription.
            Pour certains types de créneaux, l'administrateur peut restreindre l'accès à une liste d'utilisateurs autorisés.
            Dans ce cas, l'inscription est refusée si l'adresse e-mail du demandeur ne fait pas partie de la liste configurée.
          </p>

          <h4>Pour les plongeurs (DIVER)</h4>
          <ol>
            <li>Un pictogramme 📋 apparaît sur les créneaux ouverts aux inscriptions libres.</li>
            <li>Cliquez sur le créneau, puis sur <strong>📋 S'inscrire sur la liste d'attente</strong>.</li>
            <li>
              Remplissez le formulaire d'inscription :
              <ul>
                <li><strong>Prénom / Nom</strong> — champs obligatoires.</li>
                <li><strong>E-mail</strong> (double saisie obligatoire pour éviter les erreurs)</li>
                <li><strong>Niveau de certification</strong> — sélectionner parmi la liste configurée par l'administrateur (par défaut : N1, N2, N3, N4, N5, E2, E3, E4, PE12, PE40, PE60, MF1, MF2). Les directeurs de plongée disposent d'une liste spécifique.</li>
                <li><strong>Club d'appartenance</strong> — repris automatiquement depuis votre profil utilisateur. Pour modifier votre club, rendez-vous sur la page <strong>Mon profil</strong>.</li>
                <li><strong>Nombre de plongées effectuées</strong> — champ obligatoire.</li>
                <li><strong>Date de la dernière plongée</strong> — champ obligatoire.</li>
                <li><strong>Niveau en préparation</strong> — optionnel (liste configurable par l'administrateur).</li>
                <li><strong>Commentaire pour le DP</strong> — optionnel, pour indiquer ce que vous souhaitez travailler ou faire durant la plongée.</li>
                <li><strong>Date de début du certificat médical</strong> — <em>obligatoire</em>. Le certificat doit avoir moins d'un an à la date du créneau.</li>
                <li>
                  <strong>Confirmation de la validité de la licence FFESSM</strong> — <em>obligatoire</em>.
                  Vous devez cocher : « Je confirme avoir vérifié sur le site de la FFESSM la validité de ma licence : OUI ».
                </li>
              </ul>
            </li>
            <li>Cliquez sur <strong>M'inscrire sur la liste d'attente</strong>.</li>
            <li>Un <strong>e-mail de confirmation</strong> est envoyé à l'adresse renseignée.</li>
          </ol>

          <h4>Créneau avec pièces jointes obligatoires</h4>
          <p>
            Certains créneaux exigent que le plongeur fournisse deux pièces jointes au moment de l'inscription :
          </p>
          <ul>
            <li><strong>📄 Certificat médical</strong> — scan lisible du certificat médical en cours de validité.</li>
            <li><strong>🪪 QR code de la licence FFESSM</strong> — capture d'écran ou photo du QR code disponible sur l'espace adhérent FFESSM.</li>
          </ul>
          <p>
            Lorsque ces pièces jointes sont requises, deux champs d'envoi de fichier apparaissent en bas du formulaire d'inscription.
            Formats acceptés : JPG, PNG, PDF, WebP — taille max. 5 Mo par fichier.
          </p>
          <div className="help-tip">
            💡 Les pièces jointes sont vérifiées par le directeur de plongée avant validation de votre inscription.
            Vous recevrez un e-mail selon le résultat de la vérification (dossier vérifié ✅ ou incomplet ⚠️).
            En cas de dossier incomplet, votre inscription est <strong>annulée</strong> et vous serez invité(e) à vous réinscrire avec les documents corrects.
          </div>

          <div className="help-tip">
            💡 Votre demande sera examinée par le directeur de plongée. Vous recevrez un e-mail de validation lorsqu'il aura accepté votre inscription.
          </div>

          <h4>Annuler sa demande d'inscription</h4>
          <p>
            Si vous souhaitez annuler votre demande, contactez directement le directeur de plongée du créneau.
            Une annulation après validation de votre inscription génère automatiquement un e-mail de notification au directeur.
          </p>
          <div className="help-warning">
            ⚠️ L'annulation peut perturber l'organisation des palanquées. Une fenêtre de confirmation vous rappelle cet impact avant de valider.
          </div>

          <h4>Pour les directeurs de plongée (DIVE_DIRECTOR)</h4>
          <ol>
            <li>Ouvrez le panneau de détails du créneau.</li>
            <li>
              Cliquez sur <strong>⚙️ Configurer les inscriptions libres</strong>.
              <ul>
                <li>Cochez <strong>Autoriser l'inscription libre des plongeurs</strong> pour ouvrir les inscriptions.</li>
                <li>Renseignez optionnellement une <strong>date d'ouverture</strong> (les inscriptions ne seront acceptées qu'à partir de cette date/heure).</li>
                <li>Sans date d'ouverture, les inscriptions sont actives immédiatement.</li>
                <li>
                  Cochez <strong>Exiger le certificat médical et le QR code de la licence</strong> pour obliger les plongeurs à joindre leurs pièces justificatives lors de l'inscription.
                  Le directeur de plongée devra alors vérifier manuellement chaque dossier avant de valider l'inscription.
                </li>
              </ul>
            </li>
            <li>Cliquez sur <strong>✓ Enregistrer</strong>.</li>
          </ol>
          <div className="help-tip">💡 Le bouton « Configurer les inscriptions libres » n'est visible que pour le <strong>directeur de plongée assigné</strong> sur le créneau ou son <strong>créateur</strong>. Si vous n'êtes pas encore assigné comme DP, utilisez d'abord le bouton 🤿 M'assigner comme DP.</div>

          <h4>Gérer la liste d'attente</h4>
          <p>
            La liste d'attente est accessible depuis la page <strong>Organisation des palanquées</strong> de votre créneau.
            Elle est visible uniquement par vous (DP du créneau) et les administrateurs.
          </p>
          <ol>
            <li>Les inscriptions apparaissent dans l'ordre d'arrivée (#1 = le premier inscrit).</li>
            <li>
              Pour chaque entrée, vous voyez : nom, niveau, club d'appartenance (repris depuis le profil du plongeur), e-mail, nombre de plongées, date de la dernière plongée, niveau en préparation et commentaire éventuel.
            </li>
            <li>
              Si des pièces jointes ont été fournies, des liens <strong>📄 Certificat médical</strong> et <strong>🪪 Licence FFESSM</strong> apparaissent.
              Cliquez sur ces liens pour visualiser les documents dans un nouvel onglet.
            </li>
            <li>
              Chaque dossier affiche un badge de statut :
              <ul>
                <li><strong>🕐 En attente de vérification</strong> — dossier soumis, non encore examiné.</li>
                <li><strong>✅ Dossier vérifié</strong> — pièces jointes validées par le DP.</li>
                <li><strong>⚠️ Dossier incomplet</strong> — le dossier a été rejeté ; l'inscription est supprimée et le plongeur est invité à se réinscrire avec les documents corrects.</li>
              </ul>
            </li>
            <li>
              Pour les créneaux avec pièces jointes obligatoires, utilisez les boutons :
              <ul>
                <li><strong>✅ Dossier OK</strong> — marque le dossier comme vérifié ; un e-mail de confirmation est envoyé au plongeur.</li>
                <li><strong>⚠️ Incomplet</strong> — rejette le dossier ; vous pouvez saisir un motif optionnel (ex. : « Certificat illisible »). <strong>L'inscription est supprimée</strong> et les pièces jointes sont effacées. Un e-mail est envoyé au plongeur l'invitant à se réinscrire avec un dossier complet.</li>
              </ul>
            </li>
            <li>
              Cliquez sur <strong>✓ Valider</strong> pour accepter la demande :
              le plongeur est transféré dans la liste des inscrits et reçoit un e-mail de confirmation après un délai de 15 minutes
              (pour laisser le temps au DP de réorganiser les palanquées avant que le plongeur soit notifié).
              La <strong>date du certificat médical</strong>, le <strong>commentaire</strong> et le <strong>club d'appartenance</strong> sont conservés et apparaîtront dans la liste des inscrits.
            </li>
            <li>
              Cliquez sur <strong>✕</strong> pour refuser / supprimer la demande ; 
              le plongeur ayant un compte reçoit un e-mail d'annulation.
            </li>
          </ol>
          <div className="help-tip">
            💡 Les plongeurs validés apparaissent dans la réserve <strong>Non assignés</strong> de la page d'organisation des palanquées.
          </div>
          <div className="help-tip">
            💡 Les fichiers joints (certificat médical et QR code de licence) sont automatiquement supprimés 7 jours après la date du créneau pour des raisons de confidentialité.
          </div>

          <h4>Remettre un plongeur en liste d'attente</h4>
          <p>
            Depuis la vue <strong>Organisation des palanquées</strong>, chaque post-it de plongeur (hors directeur de plongée)
            affiche un bouton <strong>Remettre en liste d'attente</strong>.
            Ce bouton est accessible au DP du créneau et aux administrateurs.
          </p>
          <ol>
            <li>Cliquez sur <strong>Remettre en liste d'attente</strong> sur le post-it du plongeur concerné.</li>
            <li>Confirmez l'action dans la fenêtre de confirmation.</li>
            <li>Le plongeur est retiré de sa palanquée et replacé en liste d'attente.</li>
            <li>Il reçoit un e-mail de notification après un délai de 15 minutes.</li>
          </ol>
        </>
      ),
    },

    // ── DÉPÔT DES FICHES DE SÉCURITÉ ─────────────────────────────────────────
    {
      id: 'depot-fiches',
      icon: '📋',
      title: 'Déposer les fiches de sécurité',
      roles: ['ADMIN', 'DIVE_DIRECTOR'],
      content: (
        <>
          <p>Après un créneau passé, le directeur de plongée peut déposer les fiches de sécurité remplies (images ou PDF) directement depuis l'application.</p>
          <h4>Accéder à la modale</h4>
          <ol>
            <li>Cliquez sur le créneau passé pour ouvrir le panneau de détails.</li>
            <li>Cliquez sur le bouton <strong>📋 Fiches de sécurité</strong>.</li>
          </ol>
          <h4>Déposer des fichiers</h4>
          <ol>
            <li>Cliquez sur <strong>📎 Sélectionner des fichiers</strong> et choisissez jusqu'à 4 fichiers (JPG, PNG, WEBP ou PDF, max 3 Mo chacun).</li>
            <li>Optionnellement, saisissez des <strong>destinataires supplémentaires</strong> dans le champ prévu (adresses séparées par des virgules) : ces personnes recevront aussi la notification par e-mail avec les fichiers en pièce jointe (adresses configurées en <strong>To</strong>, adresses supplémentaires en <strong>CC visible</strong>).</li>
            <li>Cliquez sur <strong>📤 Envoyer</strong>.</li>
          </ol>
          <div className="help-tip">💡 Le champ « Destinataires supplémentaires » permet d'envoyer la notification au président ou au responsable technique du club invité, en plus des adresses configurées dans l'administration. Les destinataires en copie voient les autres adresses présentes en CC.</div>
          <div className="help-tip">💡 Si des fiches ont déjà été déposées sur ce créneau (réenvoi), l'e-mail le mentionnera explicitement et le sujet contiendra la mention « (complément) ».</div>
          <h4>Télécharger les fiches</h4>
          <p>Tous les fichiers déposés sont accessibles depuis la même modale :</p>
          <ul>
            <li>Cliquez sur <strong>⬇️ Télécharger tout (.zip)</strong> pour obtenir une archive ZIP.</li>
            <li>Les admins peuvent supprimer un fichier individuellement avec le bouton 🗑️.</li>
            <li>Les fichiers sont enregistrés automatiquement avec une convention de nommage : <code>YYYY-MM-DD_Fiche-Securite-Saint-Lin-Nomdp-InitialPrenom-ID_XXX.ext</code> (date, préfixe fixe, nom du DP, initiale du prénom, identifiant du créneau, incrément — ex. <code>2026-05-02_Fiche-Securite-Saint-Lin-Dupont-J-123_001.pdf</code>).</li>
          </ul>
          <h4>Droits d'accès</h4>
          <ul>
            <li><strong>DP créateur ou assigné</strong> — peut déposer et consulter les fiches.</li>
            <li><strong>Admin</strong> — accès complet y compris la suppression.</li>
            <li><strong>Liste blanche</strong> — les adresses configurées dans <em>Administration → Fiches de sécurité → Accès en lecture</em> peuvent consulter et télécharger les fiches.</li>
          </ul>
        </>
      ),
    },

    // ── SAUVEGARDE & RESTAURATION (ADMIN) ───────────────────────────────────
    {
      id: 'sauvegarde',
      icon: '💾',
      title: 'Sauvegarde et restauration',
      roles: ['ADMIN'],
      content: (
        <>
          <p>La section <strong>💾 Sauvegarde</strong> est accessible via le menu utilisateur → <strong>⚙️ Administration → onglet 🛠️ Opérations</strong>.</p>

          <h4>Exporter une sauvegarde complète</h4>
          <p>Exporte l'intégralité des données : configuration, utilisateurs, créneaux, plongeurs, palanquées et listes d'attente.</p>
          <ol>
            <li>Cliquez sur <strong>💾 Exporter une sauvegarde complète</strong>.</li>
            <li>Un fichier <code>.json</code> est téléchargé automatiquement (<code>santalina-full-AAAA-MM-JJ.json</code>).</li>
          </ol>
          <div className="help-tip">💡 À utiliser avant une mise à jour importante ou pour migrer l'application vers un nouveau serveur.</div>

          <h4>Exporter configuration + utilisateurs</h4>
          <p>Exporte uniquement la configuration de l'application et les comptes utilisateurs (sans créneaux, plongeurs ni listes d'attente).</p>
          <ol>
            <li>Cliquez sur <strong>📋 Exporter configuration + utilisateurs</strong>.</li>
            <li>Un fichier <code>santalina-config-users-AAAA-MM-JJ.json</code> est téléchargé.</li>
          </ol>
          <div className="help-tip">💡 Pratique pour réinitialiser les données plongée tout en conservant les comptes et la configuration du site.</div>

          <h4>Importer une sauvegarde</h4>
          <p>Restaure une sauvegarde précédemment exportée.</p>
          <ol>
            <li>Cliquez sur <strong>📂 Choisir un fichier</strong> et sélectionnez le fichier <code>.json</code>.</li>
            <li>Cliquez sur <strong>⬆️ Importer</strong>.</li>
            <li>Un résumé indique le nombre d'éléments restaurés (config, utilisateurs, créneaux, plongeurs, palanquées, listes d'attente).</li>
          </ol>
          <div className="help-warning">⚠️ L'import est irréversible : toutes les données existantes sont supprimées avant la restauration. Effectuez une sauvegarde complète juste avant si nécessaire.</div>

          <h4>Sauvegarde des pièces jointes (fiches de sécurité)</h4>
          <p>Les fiches de sécurité déposées par les directeurs de plongée <strong>ne sont pas incluses</strong> dans la sauvegarde JSON (volume trop important). Elles disposent de leur propre sauvegarde/restauration.</p>
          <ol>
            <li>Cliquez sur <strong>📦 Exporter les pièces jointes (.zip)</strong> pour télécharger une archive contenant tous les fichiers déposés avec leurs métadonnées.</li>
          </ol>
          <h4>Restaurer les pièces jointes</h4>
          <p>À effectuer <em>après</em> l'import de la sauvegarde JSON.</p>
          <ol>
            <li>Importez d'abord le fichier <code>.json</code> (les créneaux doivent être présents en base).</li>
            <li>Sélectionnez ensuite le fichier <code>santalina-attachments-AAAA-MM-JJ.zip</code> dans la section <strong>Restaurer depuis un ZIP</strong>.</li>
            <li>L'application reccrée les enregistrements dans la base et copie les fichiers au bon emplacement.</li>
          </ol>
          <div className="help-tip">💡 Si le ZIP de pièces jointes n'est pas restauré, les créneaux n'afficheront aucune fiche déposée — c'est le comportement souhaité.</div>
        </>
      ),
    },

    // ── CONNEXION / INSCRIPTION ───────────────────────────────────────────────
    {
      id: 'connexion',
      icon: '🔐',
      title: 'Se connecter / S\'inscrire',
      content: (
        <>
          <h4>Se connecter</h4>
          <ol>
            <li>Cliquez sur <strong>🔐 Connexion</strong> dans la barre de navigation.</li>
            <li>Saisissez votre email et votre mot de passe.</li>
            <li>Cliquez sur <strong>Se connecter</strong>.</li>
          </ol>
          <h4>S'inscrire (si activé)</h4>
          <ol>
            <li>Cliquez sur <strong>🔐 Connexion</strong>, puis sur <strong>Pas encore de compte ? S'inscrire</strong>.</li>
            <li>Remplissez votre <strong>prénom</strong>, <strong>nom</strong>, <strong>email</strong> et <strong>téléphone</strong>, puis sélectionnez optionnellement votre <strong>club d'appartenance</strong>, et acceptez la politique de confidentialité.</li>
            <li>Un <strong>email de confirmation</strong> vous est envoyé. Aucun mot de passe n'est demandé à ce stade.</li>
            <li>Cliquez sur le lien reçu par email pour accéder à la page d'activation.</li>
            <li>Définissez votre mot de passe&nbsp;: vous êtes automatiquement connecté.</li>
            <li>Votre compte est créé avec le rôle <strong>Plongeur</strong>. Un administrateur peut ensuite modifier votre rôle.</li>
          </ol>
          <div className="help-tip">💡 Le lien d'activation est valable <strong>24 heures</strong>. Si vous ne le retrouvez pas, vérifiez le dossier spam.</div>
          <h4>Mot de passe oublié</h4>
          <ol>
            <li>Dans la fenêtre de connexion, cliquez sur <strong>Mot de passe oublié ?</strong>.</li>
            <li>Saisissez votre email. Un lien de réinitialisation (valable 30 minutes) vous sera envoyé.</li>
          </ol>
        </>
      ),
    },

    // ── MON PROFIL ────────────────────────────────────────────────────────────
    {
      id: 'profil',
      icon: '👤',
      title: 'Mon profil',
      content: (
        <>
          <p>La page <strong>Mon profil</strong> vous permet de consulter et modifier vos informations personnelles.</p>
          <ul>
            <li><strong>Prénom</strong> et <strong>Nom</strong> — affichés dans le menu et les listes de plongeurs.</li>
            <li><strong>Email</strong> — identifiant de connexion.</li>
            <li><strong>Téléphone</strong> — champ <em>optionnel</em>. Format attendu : <code>0612345678</code> ou <code>+33612345678</code>. Utilisé pour contacter le directeur de plongée.</li>
            <li><strong>N° de licence fédérale</strong> — champ <em>optionnel</em>. Format attendu : <code>A-14-1234567890</code> (lettre, tiret, 2 chiffres, tiret, 6 à 10 chiffres). S'il est renseigné, il sera automatiquement repris lorsque vous êtes sélectionné comme directeur de plongée sur un créneau, et apparaîtra dans la fiche de sécurité Excel.</li>
            <li><strong>Club d'appartenance</strong> — champ <em>optionnel</em>. Votre club est automatiquement repris lors de votre inscription en liste d'attente sur un créneau ouvert aux inscriptions libres, et apparaît dans la liste d'attente visible par le directeur de plongée.</li>
            <li><strong>Mot de passe</strong> — modifiable depuis cette page. Le nouveau mot de passe doit contenir au moins <strong>8 caractères</strong>, une <strong>majuscule</strong>, un <strong>chiffre</strong> et un <strong>caractère spécial</strong>.</li>
          </ul>
          <p>Accès : cliquez sur votre nom dans la barre de navigation → <strong>👤 Mon profil</strong>.</p>
        </>
      ),
    },

    // ── GESTION UTILISATEURS (ADMIN) ─────────────────────────────────────────
    {
      id: 'gestion-utilisateurs',
      icon: '👥',
      title: 'Gérer les utilisateurs',
      roles: ['ADMIN'],
      content: (
        <>
          <p>La gestion des utilisateurs est accessible via le menu utilisateur → <strong>⚙️ Administration → onglet 👥 Utilisateurs</strong>.</p>
          <p>La page d'administration est organisée en onglets : <strong>⚙️ Général</strong>, <strong>📚 Référentiels</strong>, <strong>👥 Utilisateurs</strong> et <strong>🛠️ Opérations</strong>.</p>

          <h4>Créer un utilisateur</h4>
          <ol>
            <li>Cliquez sur <strong>+ Nouvel utilisateur</strong>.</li>
            <li>Renseignez le prénom, le nom, l'email et le mot de passe provisoire.</li>
            <li>Renseignez optionnellement le téléphone (format <code>0612345678</code> ou <code>+33612345678</code>), le N° de licence fédérale (format <code>A-14-1234567</code>) et le club d'appartenance.</li>
            <li>Attribuez un ou plusieurs rôles :
              <ul>
                <li><strong>🏊 Plongeur</strong> — peut consulter le calendrier et ses créneaux.</li>
                <li><strong>🤿 Directeur de plongée</strong> — peut créer des créneaux et gérer les plongeurs.</li>
                <li><strong>🔑 Administrateur</strong> — accès complet, gestion des utilisateurs et de la configuration.</li>
              </ul>
            </li>
            <li>Cliquez sur <strong>Créer</strong>.</li>
          </ol>

          <h4>Modifier un utilisateur</h4>
          <ol>
            <li>Dans le tableau des utilisateurs, cliquez sur <strong>✏️ Modifier</strong> sur la ligne concernée.</li>
            <li>Modifiez l'email, le nom, le téléphone (optionnel), le N° de licence (optionnel) ou le club d'appartenance (optionnel).</li>
            <li>Cliquez sur <strong>Enregistrer</strong>.</li>
          </ol>

          <h4>Changer le rôle d'un utilisateur</h4>
          <ol>
            <li>Dans la colonne <strong>Rôles</strong>, cochez ou décochez les rôles souhaités directement dans le tableau.</li>
            <li>Le changement est immédiatement pris en compte.</li>
          </ol>

          <h4>Supprimer un utilisateur</h4>
          <ol>
            <li>Cliquez sur <strong>🗑</strong> à droite de la ligne de l'utilisateur.</li>
            <li>La suppression est immédiate et irréversible.</li>
          </ol>
          <div className="help-warning">⚠️ La suppression d'un utilisateur ne supprime pas ses inscriptions sur les créneaux existants.</div>

          <h4>Exporter la liste des utilisateurs (CSV)</h4>
          <p>Cliquez sur <strong>📥 Exporter CSV</strong> pour télécharger un fichier CSV contenant tous les comptes, triés par club.
            Le fichier est encodé en UTF-8 (avec BOM) avec le séparateur point-virgule (compatible Excel sans problème d'accents).</p>
          <p>Colonnes exportées : <code>club</code>, <code>nom</code>, <code>prénom</code>, <code>email</code>, <code>téléphone</code>, <code>licence</code>, <code>roles</code>.</p>
          <p>La colonne <code>roles</code> contient le ou les rôles de l'utilisateur en français (<em>Administrateur</em>, <em>Directeur de plongée</em>, <em>Plongeur</em>), séparés par une virgule si l'utilisateur a plusieurs rôles.</p>

          <h4>Importer des utilisateurs depuis un CSV</h4>
          <ol>
            <li>Préparez un fichier CSV UTF-8 avec la ligne d'en-tête : <code>club;nom;prenom;email;telephone;licence</code> (la colonne <code>roles</code> est ignorée à l'import).</li>
            <li>Cliquez sur <strong>📤 Importer CSV</strong> pour afficher le panneau d'import.</li>
            <li>Sélectionnez le fichier CSV.</li>
            <li>Saisissez un mot de passe provisoire qui sera assigné à tous les comptes importés (minimum 8 caractères, 1 majuscule, 1 chiffre, 1 caractère spécial requis).</li>
            <li>Cliquez sur <strong>Importer</strong>.</li>
          </ol>
          <p>Les utilisateurs dont l'adresse e-mail est déjà présente dans la base sont automatiquement ignorés (aucune modification du compte existant). Le résultat affiche le nombre de comptes importés, ignorés et les éventuelles erreurs de format.</p>
          <div className="help-tip">💡 Le fichier CSV exporté peut servir de modèle pour préparer un import.</div>
        </>
      ),
    },

    // ── MES STATISTIQUES (DP + ADMIN) ────────────────────────────────────────
    {
      id: 'mes-statistiques',
      icon: '📊',
      title: 'Mes statistiques',
      roles: ['ADMIN', 'DIVE_DIRECTOR'],
      content: (
        <>
          <p>Chaque directeur de plongée peut consulter ses propres statistiques via le menu utilisateur → <strong>📊 Mes statistiques</strong>.</p>

          <h4>Filtres de période</h4>
          <ul>
            <li><strong>Année</strong> — sélectionnez une année ou « Toutes ».</li>
            <li><strong>Mois</strong> — disponible uniquement si une année est sélectionnée.</li>
          </ul>

          <h4>Indicateurs clés</h4>
          <ul>
            <li>Créneaux dirigés, plongeurs encadrés, capacité totale, jours de plongée.</li>
            <li>Ratio moyen plongeurs / créneau et taux de remplissage (jauge).</li>
            <li><strong>Record du jour</strong> — date (JJ/MM/AAAA) et nombre maximal de plongeurs en une journée.</li>
            <li><strong>Record du mois</strong> — meilleur mois et nombre de plongeurs.</li>
          </ul>

          <h4>Visualisations</h4>
          <ul>
            <li>Courbe d'évolution mensuelle (si une année est sélectionnée) ou annuelle.</li>
            <li>Répartition par club, par type de créneau, par jour de la semaine et par niveau de plongeur.</li>
          </ul>

          <h4>Export PDF</h4>
          <p>Cliquez sur <strong>📄 Exporter PDF</strong> pour télécharger un rapport personnalisé incluant l'ensemble de vos statistiques.</p>
          <div className="help-tip">💡 Les dates sont affichées au format JJ/MM/AAAA.</div>
        </>
      ),
    },

    // ── STATISTIQUES (ADMIN) ─────────────────────────────────────────────────
    {
      id: 'statistiques',
      icon: '📊',
      title: 'Consulter les statistiques',
      roles: ['ADMIN'],
      content: (
        <>
          <p>Le tableau de bord des statistiques est accessible via le menu utilisateur → <strong>📊 Statistiques</strong> (réservé aux administrateurs).</p>

          <h4>Filtres de période</h4>
          <ul>
            <li><strong>Année</strong> — sélectionnez une année ou « Toutes » pour afficher toutes les données.</li>
            <li><strong>Mois</strong> — disponible uniquement si une année est sélectionnée. Permet de restreindre l'affichage à un mois précis.</li>
          </ul>

          <h4>Indicateurs clés (KPI)</h4>
          <p>Une rangée de cartes synthétise les chiffres du tableau de bord :</p>
          <ul>
            <li>Nombre de créneaux et de plongées inscrites.</li>
            <li>Jours actifs (jours ayant au moins un créneau sur la période).</li>
            <li>Taux de remplissage global (jauge).</li>
            <li>Clubs et Directeurs de plongée actifs sur la période.</li>
            <li>Ratio moyen plongeurs / créneau.</li>
            <li><strong>Record du jour</strong> — date (JJ/MM/AAAA) et nombre maximal de plongeurs en une journée.</li>
            <li><strong>Record du mois</strong> — meilleur mois et nombre de plongeurs.</li>
          </ul>

          <h4>Évolution par période</h4>
          <ul>
            <li>Courbe d'évolution mensuelle (si une année est sélectionnée) ou annuelle.</li>
            <li>Tableau récapitulatif avec les colonnes Période, Créneaux, Plongées.</li>
          </ul>

          <h4>Répartition</h4>
          <ul>
            <li><strong>Par club</strong> — barres proportionnelles Plongées et Créneaux, triées par nombre de plongées.</li>
            <li><strong>Par type de créneau</strong> — même format (Exploration, Formation, Apnée…).</li>
            <li><strong>Par jour de la semaine</strong> — barres groupées Créneaux / Plongées pour chaque jour.</li>
            <li><strong>Par niveau de plongeur</strong> — barres proportionnelles du nombre d'inscriptions par niveau.</li>
          </ul>

          <h4>Par Directeur de Plongée</h4>
          <p>Un accordéon liste chaque DP actif sur la période :</p>
          <ul>
            <li>Nombre total de directions et moyenne de plongeurs par session.</li>
            <li>Courbe et tableau détaillés par année, puis par mois (si une année est filtrée).</li>
          </ul>

          <h4>Export PDF</h4>
          <p>Cliquez sur <strong>📄 Exporter PDF</strong> pour télécharger un rapport complet incluant tous les indicateurs et graphiques de la période sélectionnée.</p>
          <div className="help-tip">💡 Les dates sont toujours affichées au format JJ/MM/AAAA dans les rapports et les exports PDF.</div>
        </>
      ),
    },

    // ── CONFIGURATION (ADMIN) ────────────────────────────────────────────────
    {
      id: 'configuration',
      icon: '⚙️',
      title: 'Configuration de l\'application',
      roles: ['ADMIN'],
      content: (
        <>
          <p>La configuration est accessible via le menu utilisateur → <strong>⚙️ Administration</strong>.</p>

          <h4>Configuration du lac</h4>
          <ul>
            <li><strong>Nom du site</strong> — affiché dans la barre de navigation et les exports.</li>
            <li><strong>Capacité max de plongeurs</strong> — valeur par défaut à la création d'un créneau.</li>
            <li><strong>Durée maximale d'un créneau</strong> — modifiable via le formulaire dédié (1–24h). Doit être supérieure ou égale à la durée minimale.</li>
            <li><strong>Durée par défaut d'un créneau</strong> — pré-sélectionnée à la création d'un créneau (1–12h).</li>
            <li><strong>Durée min d'un créneau</strong> — fixée dans la configuration applicative (non modifiable via l'interface).</li>
            <li><strong>Résolution de la grille horaire</strong> — en minutes (15, 30 ou 60).</li>
          </ul>

          <h4>Listes configurables</h4>
          <ul>
            <li><strong>Types de plongée</strong> — ex : Exploration, Formation, Apnée. Chaque entrée peut être personnalisée avec une couleur.</li>
            <li><strong>Clubs</strong> — liste des clubs participants. Utilisée à deux endroits : associée à chaque <strong>créneau</strong> (club organisateur) et proposée aux plongeurs lors de leur <strong>inscription libre</strong> pour indiquer leur club d'appartenance.</li>
            <li><strong>Types de créneaux réservés</strong> — liste de types de créneaux qui ne peuvent être créés que par des utilisateurs autorisés.</li>
            <li><strong>Clubs réservés</strong> — liste de clubs pour lesquels la création de créneaux est restreinte.</li>
            <li><strong>E-mails autorisés pour les créneaux réservés</strong> — adresses e-mail autorisées à créer des créneaux de type ou de club réservé.</li>
            <li><strong>Niveaux de plongeurs</strong> — liste maître de tous les niveaux de certification, utilisée par le DP pour l'ajout manuel d'un plongeur sur un créneau.</li>
          </ul>

          <h4>Niveaux d'inscription libre</h4>
          <p>Dans l'onglet <strong>📚 Référentiels</strong>, la section <strong>🎓 Niveaux d'inscription libre</strong> permet de configurer quatre listes indépendantes :</p>
          <ul>
            <li><strong>Niveaux plongeurs</strong> — niveaux proposés aux plongeurs lors de l'inscription libre (par défaut : N1 à MF2).</li>
            <li><strong>Niveaux directeur de plongée</strong> — niveaux proposés aux DP lors de leur auto-inscription (par défaut : N5, E3, E4, MF1, MF2).</li>
            <li><strong>Niveaux en préparation</strong> — liste optionnelle proposée dans le formulaire d'inscription libre (par défaut : Aucun, N1 à PV2).</li>
            <li><strong>Aptitudes</strong> — aptitudes proposées dans la vue palanquées (ex. PE40, PA60, E4…). Utilisées pour qualifier les plongeurs dans l'organisation des palanquées.</li>
          </ul>
          <p>Chaque liste est modifiable : un niveau par ligne. Les modifications sont prises en compte immédiatement.</p>

          <h4>Accès &amp; inscriptions</h4>
          <ul>
            <li>
              <strong>Accès public au calendrier</strong> — si désactivé, les visiteurs non connectés voient une page de connexion au lieu du calendrier.
            </li>
            <li>
              <strong>Inscription libre</strong> — si désactivé, seul un administrateur peut créer des comptes. Le bouton "S'inscrire" est masqué.
            </li>
          </ul>

          <h4>Notifications par e-mail (admin)</h4>
          <p>
            La section <strong>🔔 Notifications par e-mail</strong> de l'administration permet d'activer ou de
            désactiver chaque type de notification pour l'ensemble des utilisateurs.
            Lorsqu'une notification est désactivée globalement, son contenu complet (destinataire, sujet, corps) est
            tracé dans les <strong>logs du serveur</strong> (niveau INFO) pour faciliter le débogage.
          </p>
          <ul>
            <li><strong>📩 Confirmation inscription en liste d'attente</strong> — envoyée au plongeur quand il s'inscrit en liste d'attente.</li>
            <li><strong>✅ Inscription validée</strong> — envoyée au plongeur après validation par le DP (délai de 15 min).</li>
            <li><strong>❌ Inscription annulée/supprimée</strong> — envoyée au plongeur si son inscription est annulée par un DP ou un admin.</li>
            <li><strong>⏳ Remis en liste d'attente</strong> — envoyée au plongeur si un DP le remet en liste d'attente depuis la vue palanquées (délai de 15 min).</li>
            <li><strong>📋 Nouvelles inscriptions sur un créneau (→ DP / créateur)</strong> — envoyée au directeur de plongée assigné et au créateur du créneau quand un plongeur s'inscrit librement en liste d'attente, ou est ajouté directement.</li>
            <li><strong>📋 Rappel fiche de sécurité</strong> — envoyé au directeur de plongée assigné X jours après la sortie pour lui rappeler de transmettre la fiche de sécurité remplie. Désactivée par défaut. Le délai (en jours) et le contenu du mail sont configurables. Ce rappel n'est envoyé qu'une seule fois par créneau.</li>
          </ul>

          <h4>Rapport périodique des inscriptions (admin)</h4>
          <p>
            La section <strong>📊 Rapport périodique des inscriptions</strong> permet d'envoyer automatiquement
            un fichier CSV listant toutes les nouvelles inscriptions sur le site depuis le dernier envoi.
          </p>
          <ul>
            <li><strong>Activation</strong> — cochez <em>Activer l'envoi automatique du rapport</em> pour démarrer l'envoi périodique.</li>
            <li><strong>Période d'envoi</strong> — nombre de jours entre deux envois (ex : 7 = hebdomadaire, 30 = mensuel). Le premier envoi couvre la période précédant l'activation.</li>
            <li><strong>Destinataires</strong> — liste d'adresses e-mail séparées par des virgules ou des points-virgules (administrateurs, présidents de club, responsables techniques).</li>
            <li><strong>Contenu du fichier CSV</strong> — une ligne par nouvel inscrit : <strong>club</strong>, nom, prénom, e-mail, numéro de licence et date d'inscription. Les inscriptions sont <strong>triées par club d'appartenance</strong>, puis par nom.</li>
          </ul>
          <div className="help-tip">Le rapport est vérifié et envoyé automatiquement toutes les heures. La date du dernier envoi est affichée dans l'interface une fois le rapport configuré.</div>
          <div className="help-tip">📧 <strong>Message aux destinataires :</strong> le mail précise que le destinataire reçoit ce rapport en tant qu'administrateur, président de club ou responsable technique, et l'invite à signaler au <strong>CODEP</strong> tout plongeur qui ne ferait pas partie de son club.</div>

          <h4>Envoi ou téléchargement manuel du rapport</h4>
          <p>
            La sous-section <strong>📤 Envoi ou téléchargement manuel</strong> permet de générer un rapport CSV
            pour une période personnalisée, sans attendre l'envoi automatique.
          </p>
          <ul>
            <li><strong>Du / Au</strong> — choisissez la plage de dates souhaitée.</li>
            <li><strong>Club</strong> — filtre optionnel par club d'appartenance. Laisser sur <em>— Tous les clubs —</em> pour inclure toutes les inscriptions.</li>
            <li><strong>Destinataires</strong> — adresses e-mail cibles pour l'envoi (laisser vide pour utiliser les destinataires configurés).</li>
            <li><strong>📧 Envoyer par e-mail</strong> — envoie le rapport par e-mail aux adresses indiquées (même message CODEP inclus).</li>
            <li><strong>⬇️ Télécharger CSV</strong> — télécharge directement le fichier CSV sans envoyer de mail. Compatible Excel (encodage UTF-8 avec BOM).</li>
          </ul>
        </>
      ),
    },
    {
      id: 'notifications-profil',
      icon: '🔔',
      title: '🔔 Mes préférences de notification',
      roles: ['DIVER', 'DIVE_DIRECTOR', 'ADMIN'],
      content: (
        <>
          <p>
            Dans votre <strong>profil</strong> (menu utilisateur → Profil), la section
            <strong> 🔔 Notifications par e-mail</strong> vous permet de désactiver les types de
            notifications que vous ne souhaitez pas recevoir, indépendamment des paramètres globaux.
          </p>
          <ul>
            <li><strong>📩 Confirmation d'inscription</strong> — reçue quand vous vous inscrivez en liste d'attente.</li>
            <li><strong>✅ Inscription validée</strong> — reçue quand le DP valide votre inscription.</li>
            <li><strong>❌ Inscription annulée</strong> — reçue si votre inscription est annulée par un DP ou admin.</li>
            <li><strong>⏳ Remis en liste d'attente</strong> — reçue si vous êtes remis en liste d'attente.</li>
            <li><strong>📋 Nouvelles inscriptions (en tant que DP assigné)</strong> — reçue quand un plongeur s'inscrit sur votre créneau et que vous êtes le directeur de plongée désigné. <em>Activée par défaut.</em></li>
            <li><strong>📋 Nouvelles inscriptions (en tant que créateur)</strong> — reçue quand un plongeur s'inscrit sur un créneau que vous avez créé. <em>Désactivée par défaut.</em></li>
            <li><strong>📋 Rappel fiche de sécurité (en tant que DP assigné)</strong> — reçu quelques jours après la sortie pour vous rappeler de transmettre la fiche de sécurité remplie. <em>Activée par défaut (si la fonctionnalité est activée globalement par l'administrateur).</em></li>
          </ul>
          <p>
            <strong>Note :</strong> si la notification est désactivée globalement par l'administrateur,
            elle ne sera pas envoyée même si vous l'avez activée dans votre profil.
          </p>
        </>
      ),
    },
  ];

  // Filtrer les sections selon le rôle
  const visibleSections = sections.filter(s =>
    !s.roles || s.roles.includes(role)
  );

  // ── Données structurées pour l'export PDF ──────────────────────────────────
  const pdfSections: PdfSection[] = [
    {
      icon: '📅', title: 'Consulter le calendrier',
      items: [
        { type: 'paragraph', text: 'Le calendrier est la page principale de l\'application. Il affiche tous les créneaux de plongée disponibles.' },
        { type: 'h4', text: 'Changer de vue' },
        { type: 'ul', items: ['Jour — affiche tous les créneaux d\'une journée sur une grille horaire.', 'Semaine — affiche 7 colonnes côte à côte, une par jour.', 'Mois — vue mensuelle avec un résumé des créneaux par jour.'] },
        { type: 'paragraph', text: 'Utilisez les boutons ◀ ▶ pour naviguer d\'une période à l\'autre, ou cliquez sur un jour dans le mini-calendrier (barre latérale à gauche) pour aller directement à cette date.' },
        { type: 'h4', text: 'Ouvrir les détails d\'un créneau' },
        { type: 'paragraph', text: 'Cliquez sur un bloc de créneau pour afficher le panneau de détails : horaires, nombre de plongeurs inscrits, directeur de plongée, etc.' },
        { type: 'paragraph', text: 'Sur ordinateur, survolez un créneau pour afficher son infobulle, ou cliquez/appuyez dessus pour ouvrir ses détails. Les utilisateurs connectés ayant le rôle Administrateur ou Directeur de plongée y voient aussi l\'e-mail et le téléphone renseignés dans le profil du créateur. Les coordonnées absentes ne sont pas affichées ; les visiteurs non connectés et les comptes Plongeur n\'y ont pas accès.' },
      ],
    },
    ...(role === 'ADMIN' || role === 'DIVE_DIRECTOR' ? [
      {
        icon: '➕', title: 'Créer un créneau',
        items: [
          { type: 'paragraph' as const, text: 'La création de créneaux est réservée aux administrateurs et aux directeurs de plongée.' },
          { type: 'h4' as const, text: 'Bouton "+ Nouveau créneau" (toutes les vues)' },
          { type: 'ol' as const, items: ['Cliquez sur le bouton "+ Nouveau créneau" en haut à droite du calendrier.', 'Remplissez le formulaire : date, heure de début, heure de fin, titre (optionnel), type de plongée, club, nombre de plongeurs, notes.', 'La date est préremplie avec la date sélectionnée dans le calendrier, mais vous pouvez la modifier directement dans le formulaire.', 'Cliquez sur Créer.'] },
          { type: 'h4' as const, text: 'Depuis la vue Jour' },
          { type: 'ol' as const, items: ['Si la journée est vide, un bouton "+ Créer le premier créneau" apparaît au centre de la vue.', 'Cliquez dessus pour ouvrir le formulaire de création.'] },
          { type: 'h4' as const, text: 'Depuis la vue Semaine' },
          { type: 'ol' as const, items: ['Survolez (sur ordinateur uniquement) ou appuyez sur l\'en-tête d\'une colonne de jour dans la grille.', 'Cliquez sur le bouton + qui apparaît dans l\'en-tête.'] },
          { type: 'h4' as const, text: 'Depuis la vue Mois' },
          { type: 'ol' as const, items: ['Survolez (sur ordinateur uniquement) ou appuyez sur une cellule de jour.', 'Cliquez sur le bouton + qui apparaît en bas à droite de la cellule.'] },
          ...(role === 'ADMIN' ? [
            { type: 'h4' as const, text: '👤 Créer pour le compte d\'un autre DP (administrateurs)' },
            { type: 'paragraph' as const, text: 'En bas du formulaire de création, le champ « Créer pour le compte de… » liste les directeurs de plongée actifs. Sélectionnez un DP pour lui attribuer le créneau. Utile pour migrer des créneaux depuis une autre application ou pré-créer les créneaux de DP externes.' },
          ] : []),
          { type: 'tip' as const, text: 'La date proposée dans le formulaire correspond à votre sélection dans le calendrier. Vous pouvez la modifier avant de valider pour créer un créneau à une autre date.' },
        ],
      },
      {
        icon: '✏️', title: 'Modifier un créneau',
        items: [
          { type: 'paragraph' as const, text: 'Après création, il est possible de modifier toutes les informations d\'un créneau, y compris sa date, ses horaires (déplacement) et sa capacité.' },
          { type: 'ol' as const, items: ['Cliquez sur le créneau pour ouvrir le panneau de détails.', 'Cliquez sur l\'icône ✏️ à côté du titre du créneau.', 'Modifiez la date, l\'heure de début, l\'heure de fin, le nombre de places, le titre, le type, le club ou les notes.', 'Cliquez sur Enregistrer.'] },
          { type: 'tip' as const, text: 'Le déplacement d\'un créneau respecte les mêmes règles que la création : date passée impossible, capacité de la plage horaire cible vérifiée automatiquement.' },
        ],
      },
      {
        icon: '🗑️', title: 'Supprimer un créneau',
        items: [
          { type: 'warning' as const, text: 'La suppression d\'un créneau est définitive et supprime également tous les plongeurs inscrits.' },
          { type: 'ol' as const, items: ['Cliquez sur le créneau pour ouvrir le panneau de détails.', 'Faites défiler vers le bas et cliquez sur Supprimer le créneau.', 'La suppression est immédiate.'] },
        ],
      },
      {
        icon: '🤿', title: 'Ajouter un plongeur à un créneau',
        items: [
          { type: 'paragraph' as const, text: 'Seuls les administrateurs et les directeurs de plongée peuvent inscrire des plongeurs.' },
          { type: 'ol' as const, items: ['Cliquez sur le créneau pour ouvrir le panneau de détails.', 'Cliquez sur + Ajouter un plongeur.', 'Option 1 — Utilisateur existant : tapez son nom dans le champ de recherche et sélectionnez-le.', 'Option 2 — Saisie manuelle : renseignez directement le prénom, le nom et le niveau de certification.', 'Cliquez sur Ajouter.'] },
          { type: 'tip' as const, text: 'Le nombre de plongeurs inscrits est limité par la capacité du créneau. Quand il est atteint, le bouton d\'ajout disparaît.' },
        ],
      },
      {
        icon: '🎖️', title: 'Désigner un directeur de plongée',
        items: [
          { type: 'paragraph' as const, text: 'Chaque créneau peut avoir un seul directeur de plongée. Il est identifié par le badge 🎖️ dans la liste des plongeurs.' },
          { type: 'h4' as const, text: 'Lors de l\'ajout d\'un plongeur' },
          { type: 'ol' as const, items: ['Dans le formulaire d\'ajout, cochez 🎖 Directeur de plongée sur ce créneau.', 'Renseignez son email et son téléphone (obligatoires).', 'Renseignez optionnellement son N° de licence (prérempli automatiquement si le DP est sélectionné depuis la recherche d\'utilisateurs).', 'Cliquez sur Ajouter.'] },
          { type: 'h4' as const, text: 'Sur un plongeur déjà inscrit' },
          { type: 'ol' as const, items: ['Dans la liste des plongeurs, cliquez sur l\'icône ✏️ à côté du nom.', 'Cochez Directeur de plongée et renseignez les coordonnées.', 'Cliquez sur Enregistrer.'] },
          { type: 'h4' as const, text: 'S\'auto-assigner comme directeur (depuis le calendrier)' },
          { type: 'paragraph' as const, text: 'Si un créneau n\'a pas encore de directeur, tout directeur de plongée peut s\'y désigner directement depuis le panneau de détails.' },
          { type: 'ol' as const, items: [
            'Ouvrez le créneau (il doit être sans directeur actuellement).',
            'Cliquez sur le bouton 🤿 M\'assigner comme DP sur ce créneau.',
            'Vos informations de profil (prénom, nom, email, téléphone, N° de licence) sont utilisées automatiquement.',
            'Une fois assigné, vous pouvez configurer les inscriptions libres et gérer les plongeurs.',
          ] },
          { type: 'tip' as const, text: 'Votre numéro de téléphone est repris directement depuis Mon profil. Assurez-vous qu\'il est renseigné avant de vous assigner comme DP.' },
          { type: 'tip' as const, text: 'Les coordonnées du directeur (email, téléphone, N° licence) sont exportées dans la fiche de sécurité. La licence apparaît sur la ligne DP : NOM Prénom - Niveau - 12345678A.' },
        ],
      },
      {
        icon: '❌', title: 'Retirer un plongeur d\'un créneau',
        items: [
          { type: 'ol' as const, items: ['Cliquez sur le créneau pour ouvrir le panneau de détails.', 'Dans la liste des plongeurs, survolez (sur ordinateur uniquement) ou appuyez (mobile) sur le nom du plongeur.', 'Cliquez sur la croix ✕ à droite de son nom.'] },
          { type: 'paragraph' as const, text: 'La place est immédiatement libérée.' },
        ],
      },
      {
        icon: '📊', title: 'Exporter la fiche de sécurité',
        items: [
          { type: 'paragraph' as const, text: 'Une fiche de sécurité Excel peut être générée pour chaque créneau. Elle récapitule les plongeurs inscrits et les informations du directeur de plongée.' },
          { type: 'ul' as const, items: [
            '📊 Exporter fiche de sécurité (Excel) — aucune palanquée définie : fiche simple.',
            '📥 Exporter fiche de sécurité avec palanquées (Excel) — palanquées organisées sur une seule plongée.',
            '📥 Exporter N fiches de sécurité (Excel) — plusieurs plongées distinctes : télécharge N fichiers Excel, un par plongée.',
          ] },
          { type: 'h4' as const, text: 'Contenu de la fiche' },
          { type: 'ul' as const, items: ['Cellule B4 — Date, club et infos DP : NOM Prénom - Niveau - N°Licence.', 'Colonnes A–C — Nom, prénom et niveau de chaque plongeur.', 'Colonne D — Aptitudes du plongeur (PE20, PA40, GP…) si renseignées dans l\'organisation des palanquées.', 'Si des palanquées sont organisées, chaque palanquée est dans un tableau séparé.'] },
          { type: 'h4' as const, text: 'Export CSV' },
          { type: 'paragraph' as const, text: 'Un export CSV est également disponible depuis le panneau de détails (bouton Télécharger liste CSV). Il contient : Nom, Prénom, Niveau, Email, Directeur de plongée, Club, Date certificat médical, Commentaire.' },
          { type: 'tip' as const, text: 'Pour que la licence du DP apparaisse, elle doit être saisie dans son profil ou dans le formulaire DP sur le créneau.' },
        ],
      },
      {
        icon: '📋', title: 'Déposer les fiches de sécurité',
        items: [
          { type: 'paragraph' as const, text: 'Après un créneau passé, le directeur de plongée (ou un administrateur) peut déposer les fiches de sécurité remplies (images ou PDF).' },
          { type: 'h4' as const, text: 'Déposer des fiches' },
          { type: 'ol' as const, items: [
            'Ouvrez le panneau de détails d\'un créneau passé.',
            'Cliquez sur 📋 Fiches de sécurité.',
            'Cliquez sur 📎 Sélectionner des fichiers.',
            '(Optionnel) Ajoutez des destinataires supplémentaires séparés par des virgules (adresses configurées en To, supplémentaires en CC visible).',
            'Cliquez sur 📤 Envoyer.',
          ] },
          { type: 'tip' as const, text: 'Si des fiches ont déjà été déposées pour ce créneau, l\'e-mail de notification indiquera qu\'il s\'agit d\'un envoi complémentaire.' },
          { type: 'h4' as const, text: 'Télécharger les fiches déposées' },
          { type: 'ol' as const, items: ['Dans la modale Fiches de sécurité, cliquez sur 📦 Télécharger toutes les fiches (.zip) pour obtenir toutes les pièces jointes en une seule archive.'] },
        ],
      },
      {
        icon: '🫧', title: 'Organiser les palanquées',
        items: [
          { type: 'paragraph' as const, text: 'La page d\'organisation des palanquées permet de répartir les plongeurs en groupes de plongée par glisser-déposer.' },
          { type: 'h4' as const, text: 'Accéder à la page' },
          { type: 'ol' as const, items: ['Cliquez sur un créneau pour ouvrir le panneau de détails.', 'Cliquez sur Organiser les palanquées.'] },
          { type: 'h4' as const, text: 'Répartir les plongeurs' },
          { type: 'ul' as const, items: ['Glissez-déposez une fiche vers une palanquée ou vers "+ Nouvelle palanquée".', 'Pour retirer un plongeur d\'une palanquée, glissez-le vers la zone Non assignés.', 'Sur mobile, sélectionnez un plongeur puis choisissez une palanquée ou « Réserve » pour le remettre dans la zone non assignée.'] },
          { type: 'h4' as const, text: 'Modifier le niveau ou les aptitudes' },
          { type: 'ul' as const, items: ['Double-cliquez sur le niveau affiché pour le modifier.', 'Cliquez sur l\'icône ✎ à droite des aptitudes pour ouvrir la liste déroulante : PE12–PE60, PA12–PA60, E1–E4, GP. L\'option « — aucune — » efface l\'aptitude. Sur mobile l\'icône est toujours visible ; sur ordinateur elle apparaît au survol de la fiche.', 'Les aptitudes apparaissent en colonne D de l\'export Excel.'] },
          { type: 'tip' as const, text: 'Les modifications de niveau et d\'aptitudes sont enregistrées immédiatement sur le serveur.' },
        ],
      },
      {
        icon: '📧', title: 'Mail d\'organisation',
        items: [
          { type: 'paragraph' as const, text: 'Depuis la page Organisation des palanquées, vous pouvez envoyer un email groupé à tous les plongeurs inscrits sur le créneau.' },
          { type: 'h4' as const, text: 'Envoyer le mail' },
          { type: 'ol' as const, items: [
            'Ouvrez la page Palanquées d\'un créneau.',
            'Cliquez sur 📧 Mail d\'organisation.',
            'Vérifiez ou modifiez l\'objet et le corps du mail.',
            'Si des plongeurs n\'ont pas d\'email enregistré, un champ de saisie manuel s\'affiche pour chacun d\'eux — il reste visible jusqu\'au clic sur Envoyer.',
            '(Optionnel) Joignez un fichier (programme, carte, etc.) via le champ Pièce jointe — taille max. 3 Mo.',
            'Cliquez sur 📧 Envoyer.',
          ] },
          { type: 'h4' as const, text: 'Pièce jointe' },
          { type: 'ul' as const, items: [
            'Tout type de fichier est accepté (PDF, image, tableur…) dans la limite de 3 Mo.',
            'Le fichier est joint à chaque email envoyé aux plongeurs ainsi qu\'à la copie du DP.',
            'Le fichier temporaire est automatiquement supprimé du serveur après l\'envoi.',
          ] },
          { type: 'h4' as const, text: 'Destinataires' },
          { type: 'ul' as const, items: [
            'Les plongeurs inscrits sont en CCI (BCC) — ils ne voient pas les adresses des autres.',
            'Vous (le directeur de plongée) êtes en CC.',
            'Le champ Reply-To pointe vers votre email : les réponses vous sont adressées directement.',
          ] },
          { type: 'h4' as const, text: 'Variables' },
          { type: 'paragraph' as const, text: 'Le corps du mail peut contenir des variables qui sont remplacées automatiquement :' },
          { type: 'ul' as const, items: [
            '{siteName} — nom du site de plongée',
            '{slotDate} — date du créneau',
            '{startTime} / {endTime} — horaires',
            '{slotTitle} — titre du créneau (si renseigné)',
            '{dpName} — votre nom',
            '{dpEmail} — votre email',
            '{dpPhone} — votre téléphone',
          ] },
          { type: 'h4' as const, text: 'Personnaliser le modèle par défaut' },
          { type: 'paragraph' as const, text: 'Deux niveaux de personnalisation sont disponibles :' },
          { type: 'ul' as const, items: [
            'Modèle personnel — enregistrez votre propre modèle dans Mon profil → 📧 Modèle d\'e-mail d\'organisation.',
            'Modèle par défaut du site — un administrateur peut définir un modèle commun dans Admin → Référentiels → 📧 Modèle d\'e-mail d\'organisation par défaut.',
          ] },
          { type: 'tip' as const, text: 'L\'éditeur WYSIWYG supporte le gras, l\'italique, le souligné, les titres H2/H3, les listes à puces et numérotées.' },
        ],
      },
      {
        icon: '📊', title: 'Mes statistiques',
        items: [
          { type: 'paragraph' as const, text: 'Chaque directeur de plongée peut consulter ses propres statistiques via Mes statistiques dans la barre de navigation.' },
          { type: 'h4' as const, text: 'Filtres de période' },
          { type: 'ul' as const, items: ['Année — sélectionnez une année ou « Toutes ».', 'Mois — disponible si une année est sélectionnée.'] },
          { type: 'h4' as const, text: 'Indicateurs disponibles' },
          { type: 'ul' as const, items: [
            'Créneaux dirigés, plongeurs encadrés, capacité totale, jours de plongée.',
            'Ratio moyen plongeurs / créneau, taux de remplissage.',
            'Record du jour — date (JJ/MM/AAAA) et nombre maximal de plongeurs.',
            'Record du mois — meilleur mois et nombre de plongeurs.',
          ] },
          { type: 'h4' as const, text: 'Visualisations' },
          { type: 'ul' as const, items: [
            'Courbe d\'évolution mensuelle ou annuelle.',
            'Répartition par club, par type de créneau, par jour de la semaine et par niveau de plongeur.',
          ] },
          { type: 'tip' as const, text: 'Exportez vos statistiques en PDF depuis le bouton Exporter PDF.' },
        ],
      },
    ] : []),
    {
      icon: '🔐', title: 'Se connecter / S\'inscrire',
      items: [
        { type: 'h4', text: 'Se connecter' },
        { type: 'ol', items: ['Cliquez sur Connexion dans la barre de navigation.', 'Saisissez votre email et votre mot de passe.', 'Cliquez sur Se connecter.'] },
        { type: 'h4', text: 'S\'inscrire (si activé)' },
        { type: 'ol', items: ['Cliquez sur Connexion, puis sur Pas encore de compte ? S\'inscrire.', 'Remplissez prénom/nom, email, téléphone. Sélectionnez ensuite le <strong>club d\'appartenance</strong> (obligatoire).', 'Acceptez la politique RGPD et cochez « Je certifie sur l\'honneur être membre du club indiqué ».', 'Vous recevrez un email d\'activation. Cliquez le lien pour définir votre mot de passe (8 caractères min., majuscule, chiffre et caractère spécial requis).'] },
        { type: 'h4', text: 'Mot de passe oublié' },
        { type: 'ol', items: ['Dans la fenêtre de connexion, cliquez sur Mot de passe oublié ?.', 'Saisissez votre email. Un lien de réinitialisation vous sera envoyé.'] },
      ],
    },
    {
      icon: '👤', title: 'Mon profil',
      items: [
        { type: 'paragraph', text: 'La page Mon profil vous permet de consulter et modifier vos informations personnelles.' },
        { type: 'ul', items: ['Nom et email — affichés dans le menu et les listes de plongeurs.', 'Téléphone — utilisé pour contacter le directeur de plongée.', 'N° de licence fédérale (optionnel) — repris automatiquement si vous êtes désigné DP sur un créneau, et exporté dans la fiche de sécurité.', 'Mot de passe — modifiable depuis cette page. Doit contenir au moins 8 caractères, une majuscule, un chiffre et un caractère spécial.'] },
        { type: 'paragraph', text: 'Accès : cliquez sur votre nom dans la barre de navigation → Mon profil.' },
      ],
    },
    ...(role === 'ADMIN' ? [
      {
        icon: '👥', title: 'Gérer les utilisateurs',
        items: [
          { type: 'paragraph' as const, text: 'La gestion des utilisateurs est accessible dans Administration → onglet 👥 Utilisateurs.' },
          { type: 'paragraph' as const, text: 'La page Administration est organisée en onglets : ⚙️ Général, 📚 Référentiels, 👥 Utilisateurs et 🛠️ Opérations.' },
          { type: 'h4' as const, text: 'Créer un utilisateur' },
          { type: 'ol' as const, items: ['Cliquez sur + Nouvel utilisateur.', 'Renseignez l\'email, le nom, le téléphone et le mot de passe provisoire.', 'Attribuez un ou plusieurs rôles : Plongeur, Directeur de plongée, ou Administrateur.', 'Cliquez sur Créer.'] },
          { type: 'h4' as const, text: 'Modifier un utilisateur' },
          { type: 'ol' as const, items: ['Dans le tableau des utilisateurs, cliquez sur Modifier sur la ligne concernée.', 'Modifiez l\'email, le nom ou le téléphone.', 'Cliquez sur Enregistrer.'] },
          { type: 'h4' as const, text: 'Changer le rôle d\'un utilisateur' },
          { type: 'ol' as const, items: ['Dans la colonne Rôles, cochez ou décochez les rôles souhaités directement dans le tableau.', 'Le changement est immédiatement pris en compte.'] },
          { type: 'warning' as const, text: 'La suppression d\'un utilisateur ne supprime pas ses inscriptions sur les créneaux existants.' },
        ],
      },
      {
        icon: '📊', title: 'Consulter les statistiques',
        items: [
          { type: 'paragraph' as const, text: 'Le tableau de bord des statistiques est accessible via Statistiques dans la barre de navigation (réservé aux administrateurs).' },
          { type: 'h4' as const, text: 'Filtres de période' },
          { type: 'ul' as const, items: ['Année — sélectionnez une année ou « Toutes » pour afficher toutes les données.', 'Mois — disponible uniquement si une année est sélectionnée.'] },
          { type: 'h4' as const, text: 'Indicateurs clés (KPI)' },
          { type: 'ul' as const, items: [
            'Créneaux, plongées inscrites, jours actifs, taux de remplissage.',
            'Clubs actifs, directeurs de plongée actifs sur la période.',
            'Ratio moyen plongeurs / créneau.',
            'Record du jour — date (JJ/MM/AAAA) et nombre maximal de plongeurs.',
            'Record du mois — meilleur mois et nombre de plongeurs.',
          ] },
          { type: 'h4' as const, text: 'Évolution par période' },
          { type: 'ul' as const, items: ['Courbe mensuelle (si une année est filtrée) ou annuelle.', 'Tableau Période / Créneaux / Plongées.'] },
          { type: 'h4' as const, text: 'Répartition' },
          { type: 'ul' as const, items: [
            'Par club — barres proportionnelles Plongées et Créneaux.',
            'Par type de créneau.',
            'Par jour de la semaine — barres groupées.',
            'Par niveau de plongeur.',
          ] },
          { type: 'h4' as const, text: 'Par Directeur de Plongée' },
          { type: 'ul' as const, items: ['Nombre de directions et moyenne plongeurs / session.', 'Détail par année et par mois en accordéon.'] },
          { type: 'tip' as const, text: 'Utilisez le bouton Exporter PDF pour télécharger un rapport complet de la période sélectionnée.' },
        ],
      },
      {
        icon: '⚙️', title: 'Configuration de l\'application',
        items: [
          { type: 'paragraph' as const, text: 'La configuration est accessible dans Administration.' },
          { type: 'h4' as const, text: 'Configuration du lac' },
          { type: 'ul' as const, items: ['Nom du site — affiché dans la barre de navigation et les exports.', 'Capacité max de plongeurs — valeur par défaut à la création d\'un créneau.', 'Durée min / max d\'un créneau — en heures.', 'Résolution de la grille horaire — en minutes (15, 30 ou 60).'] },
          { type: 'h4' as const, text: 'Listes configurables' },
          { type: 'ul' as const, items: ['Types de plongée — ex : Exploration, Formation, Apnée.', 'Clubs — liste des clubs participants.', 'Niveaux de plongeurs — liste maître pour l\'ajout manuel d\'un plongeur.'] },
          { type: 'h4' as const, text: 'Niveaux d\'inscription libre' },
          { type: 'ul' as const, items: ['Niveaux plongeurs — proposés aux plongeurs lors de l\'inscription libre.', 'Niveaux directeur de plongée — proposés aux DP lors de leur auto-inscription.', 'Niveaux en préparation — liste optionnelle dans le formulaire d\'inscription.'] },
          { type: 'h4' as const, text: 'Accès & inscriptions' },
          { type: 'ul' as const, items: ['Accès public au calendrier — si désactivé, les visiteurs non connectés voient une page de connexion.', 'Inscription libre — si désactivé, seul un administrateur peut créer des comptes.'] },
          { type: 'h4' as const, text: 'Rapport périodique des inscriptions' },
          { type: 'ul' as const, items: [
            'Activation — cochez « Activer l\'envoi automatique du rapport » pour démarrer l\'envoi périodique.',
            'Période d\'envoi — nombre de jours entre deux envois (ex : 7 = hebdomadaire, 30 = mensuel).',
            'Destinataires — liste d\'adresses e-mail séparées par des virgules ou des points-virgules.',
            'Contenu CSV — trié par club, puis nom : club, nom, prénom, e-mail, licence, date d\'inscription.',
            'Message CODEP — le mail invite le destinataire à signaler tout plongeur hors club au CODEP.',
            'Déclenchement manuel — envoi ou téléchargement CSV pour une période personnalisée.',
          ] },
        ],
      },
      {
        icon: '💾', title: 'Sauvegarde et restauration',
        items: [
          { type: 'paragraph' as const, text: 'Section accessible dans Administration → onglet 🛠️ Opérations.' },
          { type: 'h4' as const, text: 'Exporter une sauvegarde complète' },
          { type: 'paragraph' as const, text: 'Exporte tout : configuration, utilisateurs, créneaux, plongeurs, palanquées et listes d\'attente.' },
          { type: 'ol' as const, items: ['Cliquez sur Exporter une sauvegarde complète.', 'Le fichier santalina-full-AAAA-MM-JJ.json est téléchargé.'] },
          { type: 'h4' as const, text: 'Exporter configuration + utilisateurs' },
          { type: 'paragraph' as const, text: 'Exporte la configuration et les comptes utilisateurs uniquement (sans créneaux ni listes d\'attente).' },
          { type: 'ol' as const, items: ['Cliquez sur Exporter configuration + utilisateurs.', 'Le fichier santalina-config-users-AAAA-MM-JJ.json est téléchargé.'] },
          { type: 'h4' as const, text: 'Sauvegarde des pièces jointes' },
          { type: 'paragraph' as const, text: 'Les fiches de sécurité ne sont pas dans la sauvegarde JSON. Utilisez le bouton Exporter les pièces jointes (.zip) pour les sauvegarder séparément.' },
          { type: 'h4' as const, text: 'Importer une sauvegarde' },
          { type: 'ol' as const, items: ['Cliquez sur Choisir un fichier et sélectionnez le fichier .json.', 'Cliquez sur Importer.', 'Un résumé indique le nombre d\'éléments restaurés.', 'Importez ensuite le ZIP des pièces jointes pour restaurer les fiches de sécurité.'] },
          { type: 'warning' as const, text: 'L\'import JSON est irréversible : toutes les données existantes sont supprimées avant la restauration. Sans import du ZIP de pièces jointes, les créneaux ne présenteront aucune fiche attachée.' },
        ],
      },
    ] : []),
  ];

  const handleDownloadPdf = async () => {
    const { exportHelpPdf } = await import('../utils/exportHelpPdf');
    exportHelpPdf(pdfSections, siteName);
  };

  return (
    <div className="page">
      <div className="help-page">
        <div className="help-header">
          <div className="help-header-top">
            <h1>📖 Guide d'utilisation</h1>
            <button className="help-print-btn" onClick={handleDownloadPdf} title="Télécharger le guide en PDF">📥 Télécharger PDF</button>
          </div>
          <p>Retrouvez ici toutes les informations pour utiliser l'application de réservation de créneaux de plongée.</p>
          {role === 'GUEST' && (
            <div className="help-tip">💡 Connectez-vous pour accéder aux sections réservées aux plongeurs et aux directeurs.</div>
          )}
        </div>

        <div className="help-sections">
          {visibleSections.map(section => (
            <div key={section.id} className={`help-section ${openSection === section.id ? 'open' : ''}`}>
              <button
                className="help-section-header"
                onClick={() => toggle(section.id)}
                aria-expanded={openSection === section.id}
              >
                <span className="help-section-icon">{section.icon}</span>
                <span className="help-section-title">{section.title}</span>
                <span className="help-section-chevron">{openSection === section.id ? '▲' : '▼'}</span>
              </button>
              <div className={`help-section-body${openSection === section.id ? ' help-section-body--open' : ''}`}>
                {section.content}
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
