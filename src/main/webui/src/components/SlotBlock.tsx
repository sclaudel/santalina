import { useState, useRef, useCallback, useEffect } from 'react';
import { createPortal } from 'react-dom';
import type { AppConfig, CreatorContact, DiveSlot, Palanquee, SlotDive, SlotDiver, SlotDiverRequest, UserSearchResult } from '../types';
import { slotDiverService } from '../services/slotDiverService';
import { slotService } from '../services/slotService';
import { slotDiveService } from '../services/slotDiveService';
import { adminService } from '../services/adminService';
import { palanqueeService } from '../services/palanqueeService';
import { waitingListService } from '../services/waitingListService';
import { useAuth } from '../context/AuthContext';
import { getSlotTypeStyle } from '../utils/slotTypeColors';
import { downloadSlotIcs } from '../utils/calendarExport';
import { SelfRegistrationModal } from './SelfRegistrationModal';
import { SafetySheetModal } from './SafetySheetModal';


/** Réinitialise le zoom iOS après fermeture d'un formulaire.
 *  iOS Safari zoome automatiquement sur les inputs < 16px et ne dézoome jamais.
 *  Ce hack ajoute brièvement maximum-scale=1 pour forcer le retour à l'échelle 1. */
function resetIOSZoom() {
  const viewport = document.querySelector<HTMLMetaElement>('meta[name="viewport"]');
  if (!viewport) return;
  const original = viewport.content;
  viewport.content = original + ', maximum-scale=1';
  setTimeout(() => { viewport.content = original; }, 300);
}

interface Props {
  slot: DiveSlot;
  maxDivers?: number;
  config?: AppConfig;
  height: number;
  onDelete: (id: number) => void;
  onRefresh: () => void;
  onOpenPalanquees?: (slotId: number) => void;
  canEdit: boolean;
  currentUserId?: number;
  currentUserRole?: string;
  /** Si vrai, ouvre automatiquement le panneau de détails au montage (lien direct) */
  initialOpen?: boolean;
}

const LEVEL_COLORS: Record<string, string> = {
  // Niveaux fédéraux
  'E1':                   '#93c5fd',
  'E2':                   '#60a5fa',
  'Niveau 1':             '#3b82f6',
  'Niveau 2':             '#10b981',
  'Niveau 3':             '#f59e0b',
  'Niveau 4':             '#8b5cf6',
  'Guide de Palanquée':   '#0ea5e9',
  // Monitorat
  'MF1':                  '#ef4444',
  'MF2':                  '#dc2626',
  'Moniteur':             '#ef4444',
  'Directeur de plongée': '#991b1b',
  // PADI
  'PADI Open Water':      '#3b82f6',
  'PADI Advanced':        '#10b981',
  'PADI Rescue':          '#f59e0b',
  // Préparations
  'Prepa-N1':             '#bfdbfe',
  'Prepa-N2':             '#a7f3d0',
  'Prepa-N3':             '#fde68a',
  'Prepa-N4':             '#ddd6fe',
  'Prepa-MF1':            '#fca5a5',
  'Prepa-MF2':            '#f87171',
};

const TOOLTIP_WIDTH = 320;


const EMPTY_FORM: SlotDiverRequest = {
  firstName: '', lastName: '', level: 'Inconnu',
  email: '', phone: '', isDirector: false,
  aptitudes: undefined, licenseNumber: undefined,
};

function getLevelColor(level: string): string {
  return LEVEL_COLORS[level] ?? '#6b7280';
}

function getCapacityColor(used: number, max: number): string {
  const pct = used / max;
  if (pct >= 1)   return '#ef4444';
  if (pct >= 0.8) return '#f59e0b';
  return '#10b981';
}

function timeOptions(resolutionMinutes: number): string[] {
  const res = (resolutionMinutes > 0 && isFinite(resolutionMinutes)) ? resolutionMinutes : 15;
  const opts: string[] = [];
  for (let h = 0; h < 24; h++) {
    for (let m = 0; m < 60; m += res) {
      opts.push(`${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}`);
    }
  }
  return opts;
}

export function SlotBlock({
  slot, height, onDelete, onRefresh, onOpenPalanquees,
  canEdit, currentUserId, currentUserRole, maxDivers = 25, config, initialOpen = false,
}: Props) {
  const { user: currentUser, isAuthenticated, hasRole } = useAuth();
  const [showTooltip, setShowTooltip]         = useState(false);
  const [showDiverForm, setShowDiverForm]     = useState(false);
  const [tooltipStyle, setTooltipStyle]       = useState<React.CSSProperties>({});
  const [showHoverTooltip, setShowHoverTooltip] = useState(false);
  const [hoverTooltipStyle, setHoverTooltipStyle] = useState<React.CSSProperties>({});
  const [divers, setDivers]               = useState<SlotDiver[]>(slot.divers ?? []);
  const [creatorContact, setCreatorContact] = useState<CreatorContact | null>(null);
  const [creatorContactLoading, setCreatorContactLoading] = useState(false);
  const [creatorContactError, setCreatorContactError] = useState(false);
  const [form, setForm]                   = useState<SlotDiverRequest>(EMPTY_FORM);
  const [saving, setSaving]               = useState(false);
  const [error, setError]                 = useState('');
  const [addSuccess, setAddSuccess]        = useState('');
  const [slotLinkCopied, setSlotLinkCopied] = useState(false);
  const slotLinkCopyTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const [loading, setLoading]             = useState(false);
  // Édition d'un plongeur existant
  const [editingDiver, setEditingDiver]   = useState<SlotDiver | null>(null);
  const [editForm, setEditForm]           = useState<SlotDiverRequest>(EMPTY_FORM);
  const [editSaving, setEditSaving]       = useState(false);
  const [editError, setEditError]         = useState('');
  const [palanquees, setPalanquees]       = useState<Palanquee[]>([]);
  const [currentDiverCount, setCurrentDiverCount] = useState(slot.diverCount);
  // Édition des infos du créneau (titre, notes, type, club, date, horaires, capacité)
  const [editingInfo, setEditingInfo]   = useState(false);
  const [infoTitle, setInfoTitle]       = useState(slot.title ?? '');
  const [infoNotes, setInfoNotes]       = useState(slot.notes ?? '');
  const [infoSlotType, setInfoSlotType] = useState(slot.slotType ?? '');
  const [infoClub, setInfoClub]         = useState(slot.club ?? '');
  const [infoCapacity, setInfoCapacity] = useState(String(slot.diverCount));
  const [infoSlotDate, setInfoSlotDate]   = useState(slot.slotDate);
  const [infoStartTime, setInfoStartTime] = useState(slot.startTime?.slice(0, 5) ?? '00:00');
  const [infoEndTime, setInfoEndTime]     = useState(slot.endTime?.slice(0, 5) ?? '00:00');
  const [infoSaving, setInfoSaving]     = useState(false);
  const [infoError, setInfoError]       = useState('');
  // Valeurs courantes affichées (mises à jour après sauvegarde)
  const [currentTitle, setCurrentTitle]     = useState(slot.title ?? '');
  const [currentNotes, setCurrentNotes]     = useState(slot.notes ?? '');
  const [currentSlotType, setCurrentSlotType] = useState(slot.slotType ?? '');
  const [currentClub, setCurrentClub]       = useState(slot.club ?? '');

  // Recherche utilisateur (formulaire ajout)
  const [searchQuery, setSearchQuery]         = useState('');
  const [searchResults, setSearchResults]     = useState<UserSearchResult[]>([]);
  const [searchLoading, setSearchLoading]     = useState(false);
  // Recherche utilisateur (formulaire édition)
  const [editSearchQuery, setEditSearchQuery]     = useState('');
  const [editSearchResults, setEditSearchResults] = useState<UserSearchResult[]>([]);
  const [editSearchLoading, setEditSearchLoading] = useState(false);

  // Auto-inscription (DIVER / DP non créateur)
  const [showSelfRegModal, setShowSelfRegModal] = useState(false);
  // Entrée en liste d'attente de l'utilisateur connecté (null = pas inscrit, undefined = pas encore chargé)
  const [myWaitingEntry, setMyWaitingEntry] = useState<import('../types').WaitingListEntry | null | undefined>(undefined);
  const [cancelingMyEntry, setCancelingMyEntry] = useState(false);
  const [cancelMyEntryError, setCancelMyEntryError] = useState('');
  // Auto-désinscription depuis la liste des inscrits
  const [cancelingMyDiverEntry, setCancelingMyDiverEntry] = useState(false);
  const [cancelMyDiverError, setCancelMyDiverError] = useState('');

  // Auto-assignation comme directeur de plongée
  const [selfAssigning, setSelfAssigning]       = useState(false);
  const [selfAssignError, setSelfAssignError]   = useState('');

  // Paramètres d'inscription (DIVE_DIRECTOR / ADMIN)
  const [regOpen, setRegOpen]           = useState(slot.registrationOpen);
  const [regOpensAt, setRegOpensAt]     = useState(
    slot.registrationOpensAt ? slot.registrationOpensAt.slice(0, 16) : ''
  );
  const [regRequiresAttachments, setRegRequiresAttachments] = useState(slot.requiresAttachments ?? false);
  const [regSaving, setRegSaving]       = useState(false);
  const [regError, setRegError]         = useState('');
  const [regSuccess, setRegSuccess]     = useState('');
  const [editingReg, setEditingReg]     = useState(false);

  // Fiches de sécurité
  const [showSafetySheetModal, setShowSafetySheetModal] = useState(false);
  const [hasSafetySheets, setHasSafetySheets]           = useState(slot.hasSafetySheets ?? false);

  const times = timeOptions(config?.slotResolutionMinutes ?? 15);

  const blockRef   = useRef<HTMLDivElement>(null);
  const tooltipRef = useRef<HTMLDivElement>(null);
  const autoOpenedRef = useRef(false);

  useEffect(() => {
    return () => {
      if (slotLinkCopyTimerRef.current) {
        clearTimeout(slotLinkCopyTimerRef.current);
      }
    };
  }, []);

  const canEditThisSlot = canEdit && (
    currentUserRole === 'ADMIN' ||
    (currentUserRole === 'DIVE_DIRECTOR' && (
      slot.createdById === currentUserId ||
      divers.some(d => d.isDirector && d.userId === currentUserId)
    ))
  );
  const canViewCreatorContact = isAuthenticated && (hasRole('ADMIN') || hasRole('DIVE_DIRECTOR'));

  const loadCreatorContact = useCallback(async () => {
    if (!canViewCreatorContact || slot.createdById == null) return;
    setCreatorContactLoading(true);
    setCreatorContactError(false);
    try {
      setCreatorContact(await slotService.getCreatorContact(slot.id));
    } catch {
      setCreatorContactError(true);
    } finally {
      setCreatorContactLoading(false);
    }
  }, [canViewCreatorContact, slot.createdById, slot.id]);

  // Un créneau est passé dès que sa date+heure de fin est atteinte.
  // endTime peut être "HH:mm" ou "HH:mm:ss" — on normalise pour éviter un Invalid Date.
  const slotEndAt = new Date(`${slot.slotDate}T${slot.endTime.substring(0, 5)}:00`);
  const isPastSlot = !Number.isNaN(slotEndAt.getTime()) && slotEndAt <= new Date();

  const usedDivers     = divers.length;
  const color          = getCapacityColor(usedDivers, currentDiverCount);
  const isCompact      = height < 60;
  const hasDirector    = divers.some(d => d.isDirector);

  // Recherche utilisateur avec debounce (formulaire ajout)
  useEffect(() => {
    if (!searchQuery.trim()) { setSearchResults([]); return; }
    const t = setTimeout(async () => {
      setSearchLoading(true);
      try { setSearchResults(await adminService.searchUsers(searchQuery)); }
      catch { setSearchResults([]); }
      finally { setSearchLoading(false); }
    }, 300);
    return () => clearTimeout(t);
  }, [searchQuery]);

  // Recherche utilisateur avec debounce (formulaire édition)
  useEffect(() => {
    if (!editSearchQuery.trim()) { setEditSearchResults([]); return; }
    const t = setTimeout(async () => {
      setEditSearchLoading(true);
      try { setEditSearchResults(await adminService.searchUsers(editSearchQuery)); }
      catch { setEditSearchResults([]); }
      finally { setEditSearchLoading(false); }
    }, 300);
    return () => clearTimeout(t);
  }, [editSearchQuery]);

  // Calcule position fixed en tenant compte de l'espace disponible
  const computePos = useCallback(() => {
    if (!blockRef.current) return;
    const rect       = blockRef.current.getBoundingClientRect();
    const spaceRight = window.innerWidth - rect.right;
    const maxH       = window.innerHeight - 24;
    const top        = Math.max(8, Math.min(rect.top, window.innerHeight - maxH - 8));

    if (spaceRight >= TOOLTIP_WIDTH + 12) {
      setTooltipStyle({ position: 'fixed', top, left: rect.right + 8, width: TOOLTIP_WIDTH, maxHeight: maxH, overflowY: 'auto', zIndex: 99999 });
    } else {
      setTooltipStyle({ position: 'fixed', top, right: window.innerWidth - rect.left + 8, left: 'auto', width: TOOLTIP_WIDTH, maxHeight: maxH, overflowY: 'auto', zIndex: 99999 });
    }
  }, []);

  // Calcule position du tooltip de survol
  const computeHoverPos = useCallback(() => {
    if (!blockRef.current) return;
    const rect       = blockRef.current.getBoundingClientRect();
    const spaceRight = window.innerWidth - rect.right;
    const maxH       = window.innerHeight - 34;
    const top        = Math.max(8, Math.min(rect.top, window.innerHeight - maxH - 8));

    if (spaceRight >= TOOLTIP_WIDTH + 12) {
      setHoverTooltipStyle({ position: 'fixed', top, left: rect.right + 8, width: TOOLTIP_WIDTH, maxHeight: maxH, overflowY: 'auto', zIndex: 99998 });
    } else {
      setHoverTooltipStyle({ position: 'fixed', top, right: window.innerWidth - rect.left + 8, left: 'auto', width: TOOLTIP_WIDTH, maxHeight: maxH, overflowY: 'auto', zIndex: 99998 });
    }
  }, []);

  // Ouverture automatique si initialOpen=true (lien direct vers un créneau)
  useEffect(() => {
    if (!initialOpen || autoOpenedRef.current) return;
    autoOpenedRef.current = true;
    // Délai pour laisser le DOM se stabiliser
    const t = setTimeout(() => {
      computePos();
      setShowTooltip(true);
      setLoading(true);
      void loadCreatorContact();
      const isCanRegister = currentUserRole === 'DIVER' || (currentUserRole === 'DIVE_DIRECTOR' && !canEditThisSlot);
      if (isCanRegister) setMyWaitingEntry(null);
      Promise.all([
        slotDiverService.getBySlot(slot.id),
        palanqueeService.getBySlot(slot.id),
      ]).then(([fresh, pals]) => {
        setDivers(fresh);
        setPalanquees(pals);
      }).catch(() => {}).finally(() => setLoading(false));
      if (isCanRegister) {
        waitingListService.getMyEntry(slot.id)
          .then(e => setMyWaitingEntry(e ?? null))
          .catch(() => setMyWaitingEntry(null));
      }
      blockRef.current?.scrollIntoView({ behavior: 'smooth', block: 'center' });
    }, 300);
    return () => clearTimeout(t);
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [loadCreatorContact]);

  const handleMouseEnter = useCallback(() => {
    if (!window.matchMedia('(hover: hover) and (pointer: fine)').matches) return;
    computeHoverPos();
    setShowHoverTooltip(true);
    void loadCreatorContact();
  }, [showTooltip, computeHoverPos, loadCreatorContact]);

  const handleMouseLeave = useCallback(() => {
    setShowHoverTooltip(false);
  }, []);

  // Clic sur le bloc : ouvre / ferme
  const handleBlockClick = async (e: React.MouseEvent) => {
    e.stopPropagation();
    setShowHoverTooltip(false);
    if (showTooltip) {
      setShowTooltip(false);
      setShowDiverForm(false);
      return;
    }
    computePos();
    setShowTooltip(true);
    setLoading(true);
    void loadCreatorContact();
    const isCanRegister = currentUserRole === 'DIVER' || (currentUserRole === 'DIVE_DIRECTOR' && !canEditThisSlot);
    // Afficher le bouton S'inscrire immédiatement (optimiste), puis corriger si déjà inscrit
    if (isCanRegister) setMyWaitingEntry(null);
    try {
      const [fresh, pals] = await Promise.all([
        slotDiverService.getBySlot(slot.id),
        palanqueeService.getBySlot(slot.id),
      ]);
      setDivers(fresh);
      setPalanquees(pals);
    } catch { /* silencieux */ }
    finally { setLoading(false); }
    // Chargement de l'entrée liste d'attente indépendant — une erreur ici ne bloque pas le reste
    if (isCanRegister) {
      waitingListService.getMyEntry(slot.id)
        .then(e => setMyWaitingEntry(e ?? null))
        .catch(() => setMyWaitingEntry(null));
    }
  };

  // Clic en dehors → fermer
  useEffect(() => {
    if (!showTooltip) return;
    const onMouseDown = (e: MouseEvent) => {
      const target = e.target as Node;
      if (
        !tooltipRef.current?.contains(target) &&
        !blockRef.current?.contains(target)
      ) {
        setShowTooltip(false);
        setShowDiverForm(false);
      }
    };
    // Petit délai pour éviter que le clic d'ouverture ferme tout de suite
    const t = setTimeout(() => document.addEventListener('mousedown', onMouseDown), 10);
    return () => { clearTimeout(t); document.removeEventListener('mousedown', onMouseDown); };
  }, [showTooltip]);

  const closeTooltip = () => {
    setShowTooltip(false); setShowDiverForm(false);
    setError(''); setEditingDiver(null); setEditError('');
    setEditingInfo(false); setInfoError('');
  };

  const startEditInfo = () => {
    setInfoTitle(currentTitle);
    setInfoNotes(currentNotes);
    setInfoSlotType(currentSlotType);
    setInfoClub(currentClub);
    setInfoCapacity(String(currentDiverCount));
    setInfoSlotDate(slot.slotDate);
    setInfoStartTime(slot.startTime?.slice(0, 5) ?? '00:00');
    setInfoEndTime(slot.endTime?.slice(0, 5) ?? '00:00');
    setInfoError('');
    setEditingInfo(true);
  };

  const handleUpdateSlotInfo = async (e: React.FormEvent) => {
    e.preventDefault();
    const newCapacity = parseInt(infoCapacity, 10);
    if (!infoCapacity || isNaN(newCapacity) || newCapacity < 2) {
      setInfoError('La capacité doit être au moins 2'); return;
    }
    if (newCapacity > maxDivers) {
      setInfoError(`La capacité ne peut pas dépasser ${maxDivers}`); return;
    }
    if (newCapacity < usedDivers) {
      setInfoError(`Impossible : ${usedDivers} plongeur(s) déjà inscrits`); return;
    }
    setInfoSaving(true); setInfoError('');
    try {
      await slotService.updateSlotInfo(slot.id, {
        title: infoTitle || undefined,
        notes: infoNotes || undefined,
        slotType: infoSlotType || undefined,
        club: infoClub || undefined,
        slotDate: infoSlotDate || undefined,
        startTime: infoStartTime || undefined,
        endTime: infoEndTime || undefined,
      });
      if (newCapacity !== currentDiverCount) {
        await slotService.updateDiverCount(slot.id, newCapacity);
        setCurrentDiverCount(newCapacity);
      }
      setCurrentTitle(infoTitle);
      setCurrentNotes(infoNotes);
      setCurrentSlotType(infoSlotType);
      setCurrentClub(infoClub);
      setEditingInfo(false);
      onRefresh();
    } catch (err: unknown) {
      const m = (err as { response?: { data?: { message?: string } } })?.response?.data?.message;
      setInfoError(m || 'Erreur lors de la modification');
    } finally { setInfoSaving(false); }
  };



  const startEdit = (d: SlotDiver) => {
    setEditingDiver(d);
    setEditForm({ firstName: d.firstName, lastName: d.lastName, level: d.level,
                  email: d.email ?? '', phone: d.phone ?? '', isDirector: d.isDirector,
                  aptitudes: d.aptitudes, licenseNumber: d.licenseNumber });
    setEditSearchQuery(''); setEditSearchResults([]);
    setEditError('');
    setShowDiverForm(false);
  };

  /** Pré-remplit le formulaire d'ajout depuis un utilisateur trouvé */
  const selectUserForAdd = (u: UserSearchResult) => {
    setForm(f => ({ ...f, firstName: u.firstName, lastName: u.lastName, email: u.email ?? '', phone: u.phone ?? '', licenseNumber: u.licenseNumber }));
    setSearchQuery(''); setSearchResults([]);
  };

  /** Pré-remplit le formulaire d'édition depuis un utilisateur trouvé */
  const selectUserForEdit = (u: UserSearchResult) => {
    setEditForm(f => ({ ...f, firstName: u.firstName, lastName: u.lastName, email: u.email ?? '', phone: u.phone ?? '', licenseNumber: u.licenseNumber }));
    setEditSearchQuery(''); setEditSearchResults([]);
  };

  const handleUpdateDiver = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingDiver) return;
    if (editForm.isDirector) {
      if (!editForm.email?.trim()) { setEditError("L'email est obligatoire pour un directeur de plongée"); return; }
      if (!editForm.phone?.trim()) { setEditError("Le téléphone est obligatoire pour un directeur de plongée"); return; }
    }
    setEditSaving(true); setEditError('');
    try {
      const updated = await slotDiverService.update(slot.id, editingDiver.id, {
        ...editForm,
      });
      setDivers(prev => {
        const next = prev.map(d => d.id === updated.id ? updated : d);
        return next.sort((a, b) => (b.isDirector ? 1 : 0) - (a.isDirector ? 1 : 0)
          || a.lastName.localeCompare(b.lastName));
      });
      setEditingDiver(null);
      onRefresh();
    } catch (err: unknown) {
      const m = (err as { response?: { data?: { message?: string } } })?.response?.data?.message;
      setEditError(m || "Erreur lors de la modification");
    } finally { setEditSaving(false); }
  };

  const handleAddDiver = async (e: React.FormEvent) => {
    e.preventDefault();
    if (form.isDirector) {
      if (!form.email?.trim()) { setError("L'email est obligatoire pour un directeur de plongée"); return; }
      if (!form.phone?.trim()) { setError("Le téléphone est obligatoire pour un directeur de plongée"); return; }
      if (hasDirector)         { setError("Il y a déjà un directeur de plongée sur ce créneau"); return; }
    }
    setSaving(true); setError(''); setAddSuccess('');
    try {
      const d = await slotDiverService.add(slot.id, form);
      setDivers(prev => d.isDirector ? [d, ...prev] : [...prev, d]);
      setForm(EMPTY_FORM);
      setAddSuccess(`✓ ${d.firstName} ${d.lastName} ajouté(e) avec succès`);
      setTimeout(() => setAddSuccess(''), 3000);
      onRefresh();
    } catch (err: unknown) {
      const m = (err as { response?: { data?: { message?: string } } })?.response?.data?.message;
      setError(m || "Erreur lors de l'ajout");
    } finally { setSaving(false); }
  };

  const handleExportFiche = async () => {
    const currentSlot = { ...slot, title: currentTitle, notes: currentNotes, slotType: currentSlotType, club: currentClub, diverCount: currentDiverCount };

    if (palanquees.length === 0) {
      // Pas de palanquées : fiche simple
      const { exportFicheSecurite } = await import('../utils/exportFicheSecurite');
      exportFicheSecurite(currentSlot, divers)
        .catch(err => console.error('Export fiche sécurité :', err));
      return;
    }

    // Détecter les plongées distinctes avec palanquées
    const diveIds = [...new Set(
      palanquees
        .map(p => p.slotDiveId)
        .filter((id): id is number => id !== null && id !== undefined)
    )];

    const { exportFicheSecuriteAvecPalanquees } = await import('../utils/exportFicheSecuriteAvecPalanquees');

    if (diveIds.length <= 1) {
      // Une seule plongée (ou palanquées sans plongée assignée) : comportement actuel
      exportFicheSecuriteAvecPalanquees(currentSlot, divers, palanquees)
        .catch(err => console.error('Export fiche sécurité (palanquées) :', err));
      return;
    }

    // Plusieurs plongées avec palanquées : regrouper dans un ZIP unique (compatible mobile)
    const slotDives: SlotDive[] = await slotDiveService.getBySlot(slot.id).catch(() => []);
    const { exportMultipleFichesZip } = await import('../utils/exportMultipleFiches');
    const entries = diveIds.map(diveId => {
      const dive = slotDives.find(d => d.id === diveId);
      return {
        palanquees: palanquees.filter(p => p.slotDiveId === diveId),
        label: dive?.label ?? `Plongée ${diveId}`,
        startTime: dive?.startTime,
        endTime: dive?.endTime,
      };
    });
    exportMultipleFichesZip(currentSlot, divers, entries)
      .catch(err => console.error('Export fiches sécurité (ZIP) :', err));
  };

  const handleRemoveDiver = async (diverId: number) => {
    const diver = divers.find(d => d.id === diverId);
    const name = diver ? `${diver.firstName} ${diver.lastName}` : 'ce plongeur';
    if (!window.confirm(`Retirer ${name} du cr\u00e9neau\u00a0?`)) return;
    try {
      await slotDiverService.remove(slot.id, diverId);
      setDivers(prev => prev.filter(d => d.id !== diverId));
      onRefresh();
    } catch { /* silencieux */ }
  };

  /** Enregistre les paramètres d'inscription libre (DP). */
  const handleSaveRegistration = async (e: React.FormEvent) => {
    e.preventDefault();
    setRegSaving(true); setRegError(''); setRegSuccess('');
    try {
      await waitingListService.updateRegistration(slot.id, {
        registrationOpen: regOpen,
        registrationOpensAt: regOpensAt ? regOpensAt + ':00' : null,
        requiresAttachments: regRequiresAttachments,
      });
      setEditingReg(false);
      setRegSuccess(regOpen ? '✓ Inscriptions libres activées' : '✓ Inscriptions libres désactivées');
      setTimeout(() => setRegSuccess(''), 3000);
      onRefresh();
    } catch (err: unknown) {
      const m = (err as { response?: { data?: { message?: string } } })?.response?.data?.message;
      setRegError(m || 'Erreur lors de la mise à jour');
    } finally { setRegSaving(false); }
  };

  /** Vrai si les inscriptions sont actives maintenant. */
  const isRegNowOpen = (() => {
    if (!slot.registrationOpen) return false;
    if (!slot.registrationOpensAt) return true;
    return new Date() >= new Date(slot.registrationOpensAt);
  })();

  const handleSelfAssignDP = async () => {
    if (!currentUser) { setSelfAssignError("Utilisateur non connecté"); return; }
    const phone = currentUser.phone ?? '';
    if (!phone.trim()) {
      setSelfAssignError("Votre profil ne contient pas de numéro de téléphone. Veuillez le renseigner dans Mon profil avant de vous assigner comme DP.");
      return;
    }
    setSelfAssigning(true); setSelfAssignError('');
    try {
      const d = await slotDiverService.add(slot.id, {
        firstName:     currentUser.firstName,
        lastName:      currentUser.lastName,
        level:         'Directeur de plongée',
        email:         currentUser.email,
        phone,
        isDirector:    true,
        aptitudes:     '',
        licenseNumber: currentUser.licenseNumber ?? '',
      });
      setDivers(prev => [d, ...prev]);
      onRefresh();
    } catch (err: unknown) {
      const m = (err as { response?: { data?: { message?: string } } })?.response?.data?.message;
      setSelfAssignError(m || "Erreur lors de l'assignation");
    } finally { setSelfAssigning(false); }
  };

  // ---- Hover tooltip (desktop uniquement, lecture seule) ----
  const hoverTooltipContent = (showHoverTooltip && !showTooltip) ? createPortal(
    <div className="slot-hover-tooltip" style={hoverTooltipStyle}>
      <div className="slot-hover-tooltip-header">
        <span className="slot-hover-tooltip-title">{currentTitle || 'Créneau de plongée'}</span>
        <span className="slot-hover-tooltip-time">{slot.startTime}–{slot.endTime}</span>
      </div>
      <div className="slot-tooltip-info">
        <span>👤 {slot.createdByName}</span>
      </div>
      {canViewCreatorContact && (
        <div className="slot-creator-contact">
          {creatorContactLoading && <span>Chargement des coordonnées...</span>}
          {creatorContactError && <span>Impossible de charger les coordonnées du créateur.</span>}
          {!creatorContactLoading && !creatorContactError && creatorContact?.email && (
            <a href={`mailto:${creatorContact.email}`}>📧 {creatorContact.email}</a>
          )}
          {!creatorContactLoading && !creatorContactError && creatorContact?.phone && (
            <a href={`tel:${creatorContact.phone}`}>📞 {creatorContact.phone}</a>
          )}
        </div>
      )}
      <div className="slot-hover-tooltip-capacity" style={{ color }}>
        🤿 {usedDivers}/{currentDiverCount} plongeur{usedDivers !== 1 ? 's' : ''}
      </div>
      {(currentSlotType || currentClub) && (
        <div className="slot-tooltip-tags" style={{ marginBottom: 8 }}>
          {currentSlotType && (
            <span className="slot-tag" style={{ background: getSlotTypeStyle(currentSlotType).tagBg, color: getSlotTypeStyle(currentSlotType).tagColor }}>
              {currentSlotType}
            </span>
          )}
          {currentClub && <span className="slot-tag slot-tag-club">🏊 {currentClub}</span>}
        </div>
      )}
      {canEditThisSlot && (slot.waitingListCount ?? 0) > 0 && (
        <div className="slot-hover-waiting-badge" title="Cliquer pour gérer la liste d'attente">
          📋 {slot.waitingListCount} plongeur{(slot.waitingListCount ?? 0) > 1 ? 's' : ''} en attente
        </div>
      )}
      {divers.length === 0 ? (
        <p className="slot-tooltip-empty">Aucun plongeur inscrit</p>
      ) : (
        <ul className="slot-hover-diver-list">
          {[...divers].sort((a, b) => (b.isDirector ? 1 : 0) - (a.isDirector ? 1 : 0) || a.lastName.localeCompare(b.lastName)).map(d => (
            <li key={d.id} className={`slot-hover-diver-item${d.isDirector ? ' slot-hover-diver-director' : ''}`}>
              {d.isDirector && <span className="diver-director-badge" title="Directeur de plongée">🎖</span>}
              <span className="diver-level-dot" style={{ background: getLevelColor(d.level) }} title={d.level} />
              <span className="slot-hover-diver-name">{d.firstName} {d.lastName}</span>
              <span className="slot-hover-diver-level">{d.level}</span>
            </li>
          ))}
        </ul>
      )}

    </div>,
    document.body
  ) : null;

  // ---- Tooltip rendu via Portal (hors de tout parent overflow:hidden) ----
  const tooltipContent = showTooltip ? createPortal(
    <div
      ref={tooltipRef}
      className="slot-tooltip"
      style={tooltipStyle}
      onMouseDown={e => e.stopPropagation()}
    >
      {/* En-tête */}
      <div className="slot-tooltip-header">
        <span className="slot-tooltip-title">{currentTitle || 'Créneau de plongée'}</span>
        <div style={{ display: 'flex', gap: 6, alignItems: 'center', flexShrink: 0 }}>
          <span className="slot-tooltip-time">{slot.startTime}–{slot.endTime}</span>
          {currentUserId != null && (
            <button
              className="slot-tooltip-close"
              title="Ajouter à mon agenda (.ics)"
              onClick={() => downloadSlotIcs(slot)}
            >📅</button>
          )}
          <button
            className="slot-tooltip-close"
            title={slotLinkCopied ? 'Lien copié' : 'Copier le lien vers ce créneau'}
            onClick={() => {
              const url = `${window.location.origin}${window.location.pathname}?slot=${slot.id}`;
              navigator.clipboard.writeText(url).then(() => {
                setSlotLinkCopied(true);
                setAddSuccess('🔗 Lien copié !');
                if (slotLinkCopyTimerRef.current) clearTimeout(slotLinkCopyTimerRef.current);
                slotLinkCopyTimerRef.current = setTimeout(() => {
                  setSlotLinkCopied(false);
                  setAddSuccess('');
                }, 2500);
              }).catch(() => {});
            }}
          >{slotLinkCopied ? '✅' : '🔗'}</button>
          <button className="slot-tooltip-close" onClick={closeTooltip} title="Fermer">✕</button>
        </div>
      </div>

      {/* Infos générales */}
      <div className="slot-tooltip-info">
        <span>👤 {slot.createdByName}</span>
        <span style={{ color }}>🤿 {usedDivers}/{currentDiverCount}</span>
      </div>
      {canViewCreatorContact && (
        <div className="slot-creator-contact">
          {creatorContactLoading && <span>Chargement des coordonnées...</span>}
          {creatorContactError && <span>Impossible de charger les coordonnées du créateur.</span>}
          {!creatorContactLoading && !creatorContactError && creatorContact?.email && (
            <a href={`mailto:${creatorContact.email}`}>📧 {creatorContact.email}</a>
          )}
          {!creatorContactLoading && !creatorContactError && creatorContact?.phone && (
            <a href={`tel:${creatorContact.phone}`}>📞 {creatorContact.phone}</a>
          )}
        </div>
      )}

      {/* Tags type / club */}
      {(currentSlotType || currentClub) && !editingInfo && (
        <div className="slot-tooltip-tags">
          {currentSlotType && (
            <span className="slot-tag" style={{ background: getSlotTypeStyle(currentSlotType).tagBg, color: getSlotTypeStyle(currentSlotType).tagColor }}>
              {currentSlotType}
            </span>
          )}
          {currentClub && <span className="slot-tag slot-tag-club">🏊 {currentClub}</span>}
        </div>
      )}



      {/* Formulaire d'édition des infos du créneau */}
      {editingInfo ? (
        <form onSubmit={handleUpdateSlotInfo} className="slot-info-edit-form">
          {infoError && <div className="diver-form-error">{infoError}</div>}
          <div className="slot-info-field">
            <label>Date</label>
            <input type="date" value={infoSlotDate} onChange={e => setInfoSlotDate(e.target.value)} required />
          </div>
          <div className="slot-info-field">
            <label>Heure de début</label>
            <select value={infoStartTime} onChange={e => setInfoStartTime(e.target.value)}>
              {times.map(t => <option key={t} value={t}>{t}</option>)}
            </select>
          </div>
          <div className="slot-info-field">
            <label>Heure de fin</label>
            <select value={infoEndTime} onChange={e => setInfoEndTime(e.target.value)}>
              {times.map(t => <option key={t} value={t}>{t}</option>)}
            </select>
          </div>
          <div className="slot-info-field">
            <label>Nombre de places (max {maxDivers}{usedDivers > 0 ? `, min ${usedDivers} inscrits` : ''})</label>
            <input type="number" min={Math.max(usedDivers, 2)} max={maxDivers}
              value={infoCapacity} onChange={e => setInfoCapacity(e.target.value)} />
          </div>
          {(config?.slotTypes ?? []).length > 0 && (
            <div className="slot-info-field">
              <label>Type de créneau</label>
              <select value={infoSlotType} onChange={e => setInfoSlotType(e.target.value)}>
                <option value="">— Aucun —</option>
                {(config?.slotTypes ?? []).map(t => <option key={t} value={t}>{t}</option>)}
              </select>
            </div>
          )}
          {(config?.clubs ?? []).length > 0 && (
            <div className="slot-info-field">
              <label>Club</label>
              <select value={infoClub} onChange={e => setInfoClub(e.target.value)}>
                <option value="">— Aucun —</option>
                {(config?.clubs ?? []).map(c => <option key={c} value={c}>{c}</option>)}
              </select>
            </div>
          )}
          <div className="slot-info-field">
            <label>Titre</label>
            <input type="text" value={infoTitle} onChange={e => setInfoTitle(e.target.value)} placeholder="Ex: Formation niveau 1" />
          </div>
          <div className="slot-info-field">
            <label>Notes</label>
            <textarea value={infoNotes} onChange={e => setInfoNotes(e.target.value)} rows={2} placeholder="Informations supplémentaires..." />
          </div>
          <div className="diver-form-actions" style={{ marginTop: 6 }}>
            <button type="submit" disabled={infoSaving} className="btn-diver-save">{infoSaving ? '...' : '✓ Enregistrer'}</button>
            <button type="button" className="btn-diver-cancel" onClick={() => { setEditingInfo(false); setInfoError(''); }}>Annuler</button>
          </div>
        </form>
      ) : (
        <>
          {currentNotes && <div className="slot-tooltip-notes">📝 {currentNotes}</div>}
        </>
      )}

      {/* Liste des plongeurs */}
      <div className="slot-tooltip-divers">
        <div className="slot-tooltip-divers-title">
          Plongeurs inscrits ({usedDivers}/{currentDiverCount})
        </div>

        {loading
          ? <p className="slot-tooltip-empty">Chargement...</p>
          : divers.length === 0
            ? <p className="slot-tooltip-empty">Aucun plongeur inscrit</p>
            : (
              <ul className="diver-list">
                {[...divers].sort((a, b) => (b.isDirector ? 1 : 0) - (a.isDirector ? 1 : 0) || a.lastName.localeCompare(b.lastName)).map(d => (
                  <li key={d.id} className={`diver-item ${d.isDirector ? 'diver-item-director' : ''}`}>
                    {/* Mode affichage */}
                    {editingDiver?.id !== d.id ? (
                      <>
                        <div className="diver-main-row">
                          {d.isDirector && <span className="diver-director-badge" title="Directeur de plongée">🎖</span>}
                          <span className="diver-level-dot" style={{ background: getLevelColor(d.level) }} title={d.level} />
                          <span className="diver-name">{d.firstName} {d.lastName}</span>
                          {canEditThisSlot && (
                            <div className="diver-actions">
                              <button className="diver-edit" onClick={() => startEdit(d)} title="Modifier">✏️</button>
                              <button className="diver-remove" onClick={() => handleRemoveDiver(d.id)} title="Retirer">✕</button>
                            </div>
                          )}
                        </div>
                        <div className="diver-sub-row">
                          {d.isDirector && <span className="diver-function-tag">Dir. plongée</span>}
                          <span className="diver-level">{d.level}</span>
                        </div>
                        {d.isDirector && (d.email || d.phone) && (
                          <div className="diver-director-coords">
                            {d.email && <a href={`mailto:${d.email}`} className="diver-coord-link">📧 {d.email}</a>}
                            {d.phone && <a href={`tel:${d.phone}`} className="diver-coord-link">📞 {d.phone}</a>}
                          </div>
                        )}
                      </>
                    ) : (
                      /* Mode édition inline */
                      <form onSubmit={handleUpdateDiver} className="diver-edit-form">
                        {editError && <div className="diver-form-error">{editError}</div>}

                        {/* Recherche utilisateur existant */}
                        <div className="user-search-wrapper">
                          <input className="user-search-input"
                            placeholder="🔍 Rechercher un utilisateur..."
                            value={editSearchQuery}
                            onChange={e => setEditSearchQuery(e.target.value)}
                            autoComplete="off" />
                          {editSearchLoading && <div className="user-search-hint">Recherche...</div>}
                          {!editSearchLoading && editSearchResults.length > 0 && (
                            <ul className="user-search-results">
                              {editSearchResults.map(u => (
                                <li key={u.id} className="user-search-item" onMouseDown={() => selectUserForEdit(u)}>
                                  <span className="user-search-name">{u.name}</span>
                                  <span className="user-search-email">{u.email}</span>
                                </li>
                              ))}
                            </ul>
                          )}
                          {!editSearchLoading && editSearchQuery.trim() && editSearchResults.length === 0 && (
                            <div className="user-search-hint">Aucun utilisateur trouvé</div>
                          )}
                        </div>

                        <div className="diver-form-row">
                          <input placeholder="Prénom *" value={editForm.firstName} required
                            onChange={e => setEditForm(f => ({ ...f, firstName: e.target.value }))} />
                          <input placeholder="Nom *" value={editForm.lastName} required
                            onChange={e => setEditForm(f => ({ ...f, lastName: e.target.value }))} />
                        </div>
                        <select value={editForm.level}
                          onChange={e => setEditForm(f => ({ ...f, level: e.target.value }))}>
                          {(config?.levels ?? []).map(l => <option key={l} value={l}>{l}</option>)}
                        </select>

                        {/* Case directeur indépendante du niveau */}
                        <div className="diver-director-toggle-row">
                          {(!hasDirector || d.isDirector) ? (
                            <label className="diver-director-checkbox">
                              <input type="checkbox" checked={editForm.isDirector}
                                onChange={e => setEditForm(f => ({ ...f, isDirector: e.target.checked }))} />
                              <span>🎖 Directeur de plongée sur ce créneau</span>
                            </label>
                          ) : (
                            <div className="user-search-hint" style={{ color: '#92400e' }}>⚠️ Un directeur est déjà inscrit</div>
                          )}
                        </div>

                        {editForm.isDirector && (
                          <div className="diver-director-fields">
                            <div className="diver-director-fields-label">📋 Coordonnées (obligatoires)</div>
                            <input type="email" placeholder="Email *" required
                              value={editForm.email ?? ''}
                              onChange={e => setEditForm(f => ({ ...f, email: e.target.value }))} />
                            <input type="tel" placeholder="Téléphone *" required
                              value={editForm.phone ?? ''}
                              onChange={e => setEditForm(f => ({ ...f, phone: e.target.value }))} />
                            <input type="text" placeholder="N° de licence (optionnel)"
                              value={editForm.licenseNumber ?? ''}
                              maxLength={50}
                              onChange={e => setEditForm(f => ({ ...f, licenseNumber: e.target.value || undefined }))} />
                          </div>
                        )}
                        <div className="diver-form-actions">
                          <button type="submit" disabled={editSaving} className="btn-diver-save">
                            {editSaving ? '...' : '✓ Enregistrer'}
                          </button>
                          <button type="button" className="btn-diver-cancel"
                            onClick={() => { setEditingDiver(null); setEditError(''); }}>
                            Annuler
                          </button>
                        </div>
                      </form>
                    )}
                  </li>
                ))}
              </ul>
            )
        }
      </div>

      {/* Formulaire d'ajout d'un plongeur */}
      {canEditThisSlot && usedDivers < currentDiverCount && (
        <div className="slot-tooltip-add">
          {!showDiverForm ? (
            <button
              className="btn-add-diver"
              onClick={() => { setShowDiverForm(true); setError(''); setForm(EMPTY_FORM); setSearchQuery(''); setSearchResults([]); }}
            >
              + Ajouter un plongeur
            </button>
          ) : (
            <form onSubmit={handleAddDiver} className="diver-form">
              {error && <div className="diver-form-error">{error}</div>}
              {addSuccess && <div className="diver-form-success">{addSuccess}</div>}

              {/* Recherche utilisateur existant */}
              <div className="user-search-wrapper">
                <input
                  className="user-search-input"
                  placeholder="🔍 Rechercher un utilisateur..."
                  value={searchQuery}
                  onChange={e => setSearchQuery(e.target.value)}
                  autoComplete="off"
                />
                {searchLoading && <div className="user-search-hint">Recherche...</div>}
                {!searchLoading && searchResults.length > 0 && (
                  <ul className="user-search-results">
                    {searchResults.map(u => (
                      <li key={u.id} className="user-search-item" onMouseDown={() => selectUserForAdd(u)}>
                        <span className="user-search-name">{u.name}</span>
                        <span className="user-search-email">{u.email}</span>
                      </li>
                    ))}
                  </ul>
                )}
                {!searchLoading && searchQuery.trim() && searchResults.length === 0 && (
                  <div className="user-search-hint">Aucun utilisateur trouvé</div>
                )}
              </div>

              <div className="diver-form-row">
                <input placeholder="Prénom *" value={form.firstName} required
                  onChange={e => setForm(f => ({ ...f, firstName: e.target.value }))} />
                <input placeholder="Nom *" value={form.lastName} required
                  onChange={e => setForm(f => ({ ...f, lastName: e.target.value }))} />
              </div>
              <select value={form.level} onChange={e => setForm(f => ({ ...f, level: e.target.value }))}>
                {(config?.levels ?? []).map(l => (
                  <option key={l} value={l}>{l}</option>
                ))}
              </select>

              {/* Case à cocher directeur — indépendante du niveau */}
              <div className="diver-director-toggle-row">
                {!hasDirector ? (
                  <label className="diver-director-checkbox">
                    <input type="checkbox" checked={form.isDirector}
                      onChange={e => setForm(f => ({ ...f, isDirector: e.target.checked }))} />
                    <span>🎖 Directeur de plongée sur ce créneau</span>
                  </label>
                ) : (
                  <div className="user-search-hint" style={{ color: '#92400e' }}>⚠️ Un directeur est déjà inscrit</div>
                )}
              </div>

              {/* Champs email/téléphone obligatoires si directeur */}
              {form.isDirector && (
                <div className="diver-director-fields">
                  <div className="diver-director-fields-label">📋 Coordonnées du directeur (obligatoires)</div>
                  <input type="email" placeholder="Email *" value={form.email ?? ''} required
                    onChange={e => setForm(f => ({ ...f, email: e.target.value }))} />
                  <input type="tel" placeholder="Téléphone *" value={form.phone ?? ''} required
                    onChange={e => setForm(f => ({ ...f, phone: e.target.value }))} />
                  <input type="text" placeholder="N° de licence (optionnel)" value={form.licenseNumber ?? ''}
                    maxLength={50}
                    onChange={e => setForm(f => ({ ...f, licenseNumber: e.target.value || undefined }))} />
                </div>
              )}
              <div className="diver-form-actions">
                <button type="submit" disabled={saving} className="btn-diver-save">{saving ? '...' : 'Ajouter'}</button>
                <button type="button" className="btn-diver-cancel"
                  onClick={() => { setShowDiverForm(false); setError(''); setSearchQuery(''); setSearchResults([]); resetIOSZoom(); }}>
                  Annuler
                </button>
              </div>
            </form>
          )}
        </div>
      )}

      {/* Bouton modifier le créneau (uniquement si créneau non passé) */}
      {canEditThisSlot && !isPastSlot && !editingInfo && (
        <button className="btn-edit-slot-info" onClick={startEditInfo}>
          ✏️ Modifier le créneau
        </button>
      )}
      {canEditThisSlot && !isPastSlot && editingInfo && (
        <button className="btn-edit-slot-info btn-edit-slot-cancel" onClick={() => { setEditingInfo(false); setInfoError(''); }}>
          ✕ Annuler la modification
        </button>
      )}

      {/* Bouton fiche de sécurité (créneau passé, DP/admin) */}
      {canEditThisSlot && isPastSlot && (
        <button
          className="btn-edit-slot-info"
          style={{ background: hasSafetySheets ? '#d1fae5' : '#fef9c3', borderColor: hasSafetySheets ? '#6ee7b7' : '#fbbf24' }}
          onClick={() => setShowSafetySheetModal(true)}
        >
          {hasSafetySheets ? '✅ Fiches de sécurité' : '📋 Envoyer la fiche de sécurité'}
        </button>
      )}

      {/* Bouton téléchargement fiches de sécurité (lecture seule : non-DP autorisés) */}
      {!canEditThisSlot && isPastSlot && hasSafetySheets && (
        <button
          className="btn-edit-slot-info"
          style={{ background: '#d1fae5', borderColor: '#6ee7b7' }}
          onClick={() => setShowSafetySheetModal(true)}
        >
          ✅ Voir les fiches de sécurité
        </button>
      )}

      {/* ── Inscriptions libres (DIVER ou DIVE_DIRECTOR non créateur) ── */}
      {(currentUserRole === 'DIVER' || (currentUserRole === 'DIVE_DIRECTOR' && !canEditThisSlot)) && (() => {
        const myDiverEntry = divers.find(d => d.userId != null && d.userId === currentUserId) ?? null;
        const slotStart = slot.slotDate && slot.startTime
          ? new Date(`${slot.slotDate}T${slot.startTime.substring(0, 5)}:00`)
          : null;
        const hoursUntil = slotStart ? (slotStart.getTime() - Date.now()) / 3_600_000 : Infinity;
        const isWithin48h = hoursUntil >= 0 && hoursUntil < 48;
        return (
          <div style={{ padding: '6px 0 2px' }}>
            {!hasDirector ? (
              // Pas encore de directeur sur ce créneau — inscription non disponible
              <div className="slot-tooltip-empty" style={{ textAlign: 'center', padding: '8px 0' }}>
                ℹ️ Aucun directeur de plongée assigné à ce créneau
              </div>
            ) : myDiverEntry ? (
              // Déjà inscrit directement
              <div className="slot-waiting-own-entry">
                <div className="slot-waiting-own-entry-label">
                  ✅ Vous êtes inscrit(e) sur ce créneau
                </div>
                {isWithin48h && (
                  <div className="diver-form-error" style={{ marginBottom: 6 }}>
                    ⚠️ Attention : la sortie est dans moins de 48h. Votre annulation aura un impact sur l’organisation.
                  </div>
                )}
                {cancelMyDiverError && (
                  <div className="diver-form-error" style={{ marginBottom: 6 }}>{cancelMyDiverError}</div>
                )}
                <button
                  className="btn-cancel-own-entry"
                  disabled={cancelingMyDiverEntry}
                  onClick={async () => {
                    const warn = isWithin48h
                      ? '⚠️ La sortie est dans moins de 48h. Votre annulation aura un impact sur l’organisation.\n\nConfirmer l’annulation ?'
                      : 'Annuler votre inscription sur ce créneau ?';
                    if (!window.confirm(warn)) return;
                    setCancelingMyDiverEntry(true);
                    setCancelMyDiverError('');
                    try {
                      await slotDiverService.cancelMe(slot.id);
                      setDivers(prev => prev.filter(d => d.id !== myDiverEntry.id));
                      onRefresh();
                    } catch {
                      setCancelMyDiverError('Erreur lors de l’annulation. Veuillez réessayer.');
                    } finally {
                      setCancelingMyDiverEntry(false);
                    }
                  }}
                >
                  {cancelingMyDiverEntry ? '…' : '✕ Annuler mon inscription'}
                </button>
              </div>
            ) : myWaitingEntry ? (
              // Déjà inscrit en liste d’attente
              <div className="slot-waiting-own-entry">
                <div className="slot-waiting-own-entry-label">
                  📌 Vous êtes en liste d’attente (à partir du{' '}
                  {new Date(myWaitingEntry.registeredAt).toLocaleDateString('fr-FR', { day: '2-digit', month: '2-digit', year: 'numeric' })})
                </div>
                {cancelMyEntryError && (
                  <div className="diver-form-error" style={{ marginBottom: 6 }}>{cancelMyEntryError}</div>
                )}
                <button
                  className="btn-cancel-own-entry"
                  disabled={cancelingMyEntry}
                  onClick={async () => {
                    if (!window.confirm('Annuler votre inscription en liste d’attente ?')) return;
                    setCancelingMyEntry(true);
                    setCancelMyEntryError('');
                    try {
                      await waitingListService.cancel(slot.id, myWaitingEntry.id);
                      setMyWaitingEntry(null);
                    } catch {
                      setCancelMyEntryError('Erreur lors de l’annulation. Veuillez réessayer.');
                    } finally {
                      setCancelingMyEntry(false);
                    }
                  }}
                >
                  {cancelingMyEntry ? '…' : '✕ Annuler mon inscription'}
                </button>
              </div>
            ) : myWaitingEntry === null && isRegNowOpen ? (
              // Pas encore inscrit et inscriptions ouvertes
              <button
                className="btn btn-primary"
                style={{ width: '100%', justifyContent: 'center', padding: '10px 16px', fontSize: 14, fontWeight: 600 }}
                onClick={() => setShowSelfRegModal(true)}
              >
                S’inscrire
              </button>
            ) : null}
          </div>
        );
      })()}

      {/* ── Auto-assignation DP (DIVE_DIRECTOR non encore assigné, créneau sans directeur) ── */}
      {!hasDirector && currentUserRole === 'DIVE_DIRECTOR' && !canEditThisSlot && (
        <div className="slot-selfassign-dp">
          <button
            className="btn btn-primary slot-selfassign-btn"
            onClick={handleSelfAssignDP}
            disabled={selfAssigning}
          >
            {selfAssigning ? '⏳ Assignation…' : '🤿 M\'assigner comme DP sur ce créneau'}
          </button>
          {selfAssignError && <div className="diver-form-error">{selfAssignError}</div>}
        </div>
      )}

      {/* ── Gestion inscriptions libres (DP / ADMIN) ── */}
      {canEditThisSlot && (
        <div className="slot-registration-section">
          {regSuccess && <div className="diver-form-success">{regSuccess}</div>}
          {!editingReg ? (
            <button
              className="btn-edit-slot-info"
              style={{ background: slot.registrationOpen ? '#dcfce7' : '#f1f5f9', color: slot.registrationOpen ? '#166534' : '#475569' }}
              onClick={() => {
                setRegOpen(slot.registrationOpen);
                setRegOpensAt(slot.registrationOpensAt ? slot.registrationOpensAt.slice(0, 16) : '');
                setRegRequiresAttachments(slot.requiresAttachments ?? false);
                setRegError('');
                setEditingReg(true);
              }}
            >
              {slot.registrationOpen ? '✅ Inscriptions libres actives' : '⚙️ Configurer les inscriptions libres'}
            </button>
          ) : (
            <form onSubmit={handleSaveRegistration} className="slot-info-edit-form">
              {regError && <div className="diver-form-error">{regError}</div>}
              <label className="diver-director-checkbox" style={{ marginBottom: 8 }}>
                <input
                  type="checkbox"
                  checked={regOpen}
                  onChange={e => setRegOpen(e.target.checked)}
                />
                <span>Autoriser l'inscription libre des plongeurs</span>
              </label>
              {regOpen && (
                <div className="slot-info-field">
                  <label>Date d'ouverture des inscriptions (vide = immédiatement)</label>
                  <input
                    type="datetime-local"
                    value={regOpensAt}
                    onChange={e => setRegOpensAt(e.target.value)}
                  />
                </div>
              )}
              {regOpen && (
                <label className="diver-director-checkbox" style={{ marginBottom: 8 }}>
                  <input
                    type="checkbox"
                    checked={regRequiresAttachments}
                    onChange={e => setRegRequiresAttachments(e.target.checked)}
                  />
                  <span>Exiger le certificat médical et le QR code de la licence</span>
                </label>
              )}
              <div className="diver-form-actions" style={{ marginTop: 6 }}>
                <button type="submit" disabled={regSaving} className="btn-diver-save">
                  {regSaving ? '…' : '✓ Enregistrer'}
                </button>
                <button
                  type="button"
                  className="btn-diver-cancel"
                  onClick={() => { setEditingReg(false); setRegError(''); }}
                >
                  Annuler
                </button>
              </div>
            </form>
          )}
        </div>
      )}

      {/* Bouton export fiche de sécurité */}
      {canEditThisSlot && (
        <button className="btn-export-fiche" onClick={handleExportFiche}>
          {(() => {
            if (palanquees.length === 0) return '📊 Exporter fiche de sécurité (Excel)';
            const diveIds = [...new Set(palanquees.map(p => p.slotDiveId).filter((id): id is number => id !== null && id !== undefined))];
            if (diveIds.length >= 2) return `📥 Télécharger ${diveIds.length} fiches de sécurité (ZIP)`;
            return '📥 Exporter fiche de sécurité avec palanquées (Excel)';
          })()}
        </button>
      )}

      {/* Bouton liste d'attente (accès rapide pour DP/ADMIN) */}
      {canEditThisSlot && (slot.waitingListCount ?? 0) > 0 && (
        <button
          className="btn-export-fiche btn-waiting-list-alert"
          onClick={() => { closeTooltip(); onOpenPalanquees?.(slot.id); }}
          title="Voir et gérer la liste d'attente"
        >
          📋 {slot.waitingListCount} plongeur{(slot.waitingListCount ?? 0) > 1 ? 's' : ''} en liste d'attente →
        </button>
      )}

      {/* Bouton organisation des palanquées */}
      {canEditThisSlot && (
        <button
          className="btn-export-fiche btn-palanquees"
          onClick={() => { closeTooltip(); onOpenPalanquees?.(slot.id); }}
          title="Organiser les plongeurs en palanquées"
        >
          🤿 Organiser les palanquées
        </button>
      )}

      {/* Bouton supprimer le créneau */}
      {canEditThisSlot && (
        <button className="btn-delete-slot-tooltip"
          onClick={() => {
            if (!window.confirm('Supprimer ce créneau ? Cette action est irréversible.')) return;
            closeTooltip();
            onDelete(slot.id);
          }}>
          🗑 Supprimer le créneau
        </button>
      )}
    </div>,
    document.body   // ← Portal : rendu directement dans <body>, hors de tout overflow
  ) : null;

  return (
    <>
      <div
        ref={blockRef}
        className={`slot-block ${isCompact ? 'compact' : ''} ${showTooltip ? 'slot-block-active' : ''}`}
        style={{
          borderLeftColor: getSlotTypeStyle(currentSlotType).border,
          background: getSlotTypeStyle(currentSlotType).bg,
          cursor: 'pointer',
        }}
        onClick={handleBlockClick}
        onMouseEnter={handleMouseEnter}
        onMouseLeave={handleMouseLeave}
      >
        <div className="slot-block-content">
          <div className="slot-block-time" style={{ color: getSlotTypeStyle(currentSlotType).color }}>{slot.startTime} – {slot.endTime}</div>
          {!isCompact && currentSlotType && (
            <div className="slot-block-type" style={{ background: getSlotTypeStyle(currentSlotType).tagBg, color: getSlotTypeStyle(currentSlotType).tagColor }}>
              {currentSlotType}
            </div>
          )}
          {!isCompact && currentClub     && <div className="slot-block-club">🏊 {currentClub}</div>}
          {!isCompact && currentTitle    && <div className="slot-block-title">{currentTitle}</div>}
          <div className="slot-block-count" style={{ color }}>🤿 {usedDivers}/{currentDiverCount}</div>
          {/* Indicateur inscriptions ouvertes */}
          {!isCompact && isRegNowOpen && (currentUserRole === 'DIVER' || (currentUserRole === 'DIVE_DIRECTOR' && !canEditThisSlot)) && (
            <div className="slot-block-reg-open" title="Inscriptions ouvertes — cliquer pour s'inscrire">📋</div>
          )}
          {!isCompact && canEditThisSlot && (slot.waitingListCount ?? 0) > 0 && (
            <div className="slot-block-waiting" title={`${slot.waitingListCount} plongeur(s) en liste d'attente`}>
              📋 {slot.waitingListCount}
            </div>
          )}
          {canEditThisSlot && !isCompact && (
            <button className="slot-block-delete"
              onClick={e => {
                e.stopPropagation();
                if (!window.confirm('Supprimer ce créneau ? Cette action est irréversible.')) return;
                onDelete(slot.id);
              }}
              title="Supprimer">✕</button>
          )}
        </div>
        <div className="slot-block-bar">
          <div className="slot-block-bar-fill"
            style={{ width: `${Math.min(100, (usedDivers / currentDiverCount) * 100)}%`, background: color }} />
        </div>
      </div>
      {hoverTooltipContent}
      {tooltipContent}
      {showSelfRegModal && (
        <SelfRegistrationModal
          slot={slot}
          config={config}
          onClose={() => setShowSelfRegModal(false)}
          onSuccess={(newEmail?: string) => {
            setShowSelfRegModal(false);
            // Recharger l'entrée de l'utilisateur pour afficher le bouton d'annulation
            waitingListService.getMyEntry(slot.id).then(e => setMyWaitingEntry(e ?? null)).catch(() => {});
            const emailNote = newEmail
              ? `\n\nVotre profil a été mis à jour avec l'adresse ${newEmail}.`
              : '';
            alert(`✅ Votre inscription en liste d'attente a bien été enregistrée. Vous recevrez un e-mail de confirmation.${emailNote}`);
          }}
        />
      )}
      {showSafetySheetModal && (
        <SafetySheetModal
          slotId={slot.id}
          slotDate={slot.slotDate}
          isDP={canEditThisSlot}
          onClose={() => setShowSafetySheetModal(false)}
          onUploaded={() => setHasSafetySheets(true)}
        />
      )}
    </>
  );
}
