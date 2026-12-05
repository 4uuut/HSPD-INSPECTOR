import React, { useState, useEffect, useRef } from 'react';
import { SpeedInsights } from '@vercel/speed-insights/react';
import { PasalCalculator } from './components/PasalCalculator';
import { MegaphoneStudio } from './components/MegaphoneStudio';
import { RoleplayActions } from './components/RoleplayActions';
import { SopLibrary } from './components/SopLibrary';
import { ArrestHistory } from './components/ArrestHistory';
import { OfficerLogin } from './components/OfficerLogin';
import { RosterManagement } from './components/RosterManagement';
import { DutyControlModal } from './components/DutyControlModal';
import { WebhookSettingsModal } from './components/WebhookSettingsModal';
import { AuthorityPinModal } from './components/AuthorityPinModal';
import { PinResetAuditModal } from './components/PinResetAuditModal';
import { PinResetRealtimeNotifier } from './components/PinResetRealtimeNotifier';
import { DetectiveCaseBoard } from './components/DetectiveCaseBoard';
import { BoloAndTrafficHub } from './components/BoloAndTrafficHub';
import { VaultAuditBoard } from './components/VaultAuditBoard';
import { DestructionRegistryBoard } from './components/DestructionRegistryBoard';
import { OfficialDocumentStudio } from './components/OfficialDocumentStudio';
import { GovernmentRosterManagement } from './components/GovernmentRosterManagement';
import { GovernmentExecutiveHub } from './components/GovernmentExecutiveHub';
import { GovernmentSettingsView } from './components/GovernmentSettingsView';
import { DivisionBadgeHero } from './components/DivisionBadgeHero';
import { ModuleClearanceGuard } from './components/ModuleClearanceGuard';
import { OtpGeneratorModal } from './components/OtpGeneratorModal';
import { SpecializedDivisionsHub } from './components/SpecializedDivisionsHub';
import { CitizenDmvDatabase } from './components/CitizenDmvDatabase';
import { ForensicsLabBoard } from './components/ForensicsLabBoard';
import { CustomBrandingModal } from './components/CustomBrandingModal';
import { RecruitmentPortalSettingsModal } from './components/RecruitmentPortalSettingsModal';
import { AndroidMdtView } from './components/AndroidMdtView';
import { ExportAttendanceModal } from './components/ExportAttendanceModal';
import { SettingsView } from './components/SettingsView';
import { CitizenPublicServicePortal } from './components/CitizenPublicServicePortal';
import { DiscordReleaseAnnouncementModal } from './components/DiscordReleaseAnnouncementModal';
import { SystemPingModal } from './components/SystemPingModal';
import { DeveloperWorkspacePortal } from './components/DeveloperWorkspacePortal';
import { GlobalSystemAnnouncementBanner } from './components/GlobalSystemAnnouncementBanner';
import { OfficerBonusHub } from './components/OfficerBonusHub';
import { ComingSoonPortal } from './components/ComingSoonPortal';
import { 
  getComingSoonConfig, saveComingSoonConfig, isDeveloperBypassActive, 
  setDeveloperBypass, resetDeveloperModeAndLock, exitDeveloperSession, SAWERIA_DONATION_URL, ComingSoonConfig,
  COMING_SOON_STORAGE_KEY
} from './utils/comingSoonStorage';
import { synchronizeDpoAndDmvIntegrity } from './utils/activityMonitoringStorage';
import { getAuthorityPinConfig, formatRemainingTime, AuthorityPinConfig } from './utils/authorityPin';
import { getPendingPinResetCount, touchSuperiorHeartbeat, isOfficerMatch, isSameOfficerAccount, saveRosterToStorage, updateOfficerPinInRoster, updateOfficerAccountInRoster } from './utils/pinResetStorage';
import { getSavedDetectiveCases, saveDetectiveCases } from './utils/detectiveCaseStorage';
import { getSavedBoloAlerts, saveBoloAlerts, getSavedImpounds, saveImpounds } from './utils/boloImpoundStorage';
import { getSavedTrafficCitations, saveTrafficCitations } from './utils/trafficCitationStorage';
import { getOfficerDutyState, saveOfficerDutyState, formatDutyDuration, migrateOfficerDutyBadge } from './utils/officerDutyStorage';
import { getDiscordWebhookConfig, getSavedDiscordBotConfig, startDiscordBotGateway, buildApiUrl } from './utils/discordWebhook';
import { getCustomBranding, subscribeToBranding, DepartmentBrandingConfig } from './utils/brandingStorage';
import { checkDirectRankClearance, hasActiveUnlockedSession } from './utils/otpClearanceStorage';
import { getGovernmentRoster, subscribeToGovernmentRoster } from './utils/governmentStorage';
import { 
  ArrestRecord, OfficerProfile, OfficerAccount, isOfficerHighRank, isSupervisorOrAbove, isAtasanRank,
  DetectiveCase, BoloAlert, ImpoundRecord, TrafficCitationRecord, getDivisionArchetype, ModuleAccessKey, isGovernmentRank 
} from './types';
import { 
  Shield, Calculator, Megaphone, BookOpen, FileText, 
  Radio, Award, User, LogOut, Lock, Sparkles, BadgeCheck,
  Users, ShieldAlert, KeyRound, Power, Clock, CheckCircle2, Sliders,
  Search, Car, Crosshair, Landmark, Flame, Stamp as StampIcon,
  UserCheck, Microscope, Cloud, Database, Palette, Smartphone, Monitor, Settings,
  Building2, Crown, Globe, Activity, Zap, ChevronLeft, ChevronRight, Terminal,
  Coffee, ExternalLink, Heart, LogIn, Gamepad2, Copy, Check, X
} from 'lucide-react';
import { SampMoonLoaderModal } from './components/SampMoonLoaderModal';

import { HSPD_LOGO_URL } from './assets/logo';
import { 
  initRealtimeFirebaseSync, 
  subscribeToSyncStatus, 
  pushToFirestore,
  pushAllToFirestore, 
  syncCollectionWithFirestore,
  deleteFromFirestore,
  purgeOfficerFromCloud,
  purgeAllNonAtasanFromCloud,
  FirebaseSyncStatus 
} from './services/firebaseRealtimeSync';

import { HSPD_OFFICIAL_ROSTER, mergeWithOfficialRoster } from './data/hspdOfficialRoster';
import { recordOfficerDischarge, isOfficerDischarged, restoreDischargedOfficer } from './utils/dischargeStorage';

const STORAGE_KEY = 'hspd_arrest_records_v1';
const OFFICER_STORAGE_KEY = 'hspd_active_officer_v1';
const ROSTER_STORAGE_KEY = 'hspd_roster_database_v5';
const DUTY_STATUS_STORAGE_KEY = 'hspd_is_duty_v1';
const DUTY_START_TIME_KEY = 'hspd_duty_start_time_v1';

export default function App() {
  // Active Roster Database with official Command / Atasan personnel
  const [roster, setRoster] = useState<OfficerAccount[]>(() => {
    try {
      let saved = localStorage.getItem(ROSTER_STORAGE_KEY) || localStorage.getItem('hspd_roster_database_v4') || localStorage.getItem('hspd_roster_database_v3');
      if (saved) {
        const parsed = JSON.parse(saved);
        if (Array.isArray(parsed) && parsed.length > 0) {
          const merged = mergeWithOfficialRoster(parsed);
          localStorage.setItem(ROSTER_STORAGE_KEY, JSON.stringify(merged));
          localStorage.setItem('hspd_roster_database_v4', JSON.stringify(merged));
          localStorage.setItem('hspd_roster_database_v3', JSON.stringify(merged));
          return merged;
        }
      }
    } catch (e) {
      console.error(e);
    }
    const initial = mergeWithOfficialRoster(HSPD_OFFICIAL_ROSTER);
    try {
      localStorage.setItem(ROSTER_STORAGE_KEY, JSON.stringify(initial));
    } catch {}
    return initial;
  });

  // Current logged in officer
  const [currentOfficer, setCurrentOfficer] = useState<OfficerProfile | null>(() => {
    try {
      const saved = localStorage.getItem(OFFICER_STORAGE_KEY);
      return saved ? JSON.parse(saved) : null;
    } catch {
      return null;
    }
  });

  // Duty State per logged in officer
  const [isDuty, setIsDuty] = useState<boolean>(() => {
    try {
      const saved = localStorage.getItem(OFFICER_STORAGE_KEY);
      const officer: OfficerProfile | null = saved ? JSON.parse(saved) : null;
      if (officer?.badge) {
        return getOfficerDutyState(officer.badge).isDuty;
      }
      return false;
    } catch {
      return false;
    }
  });

  const [dutyStartTime, setDutyStartTime] = useState<number>(() => {
    try {
      const saved = localStorage.getItem(OFFICER_STORAGE_KEY);
      const officer: OfficerProfile | null = saved ? JSON.parse(saved) : null;
      if (officer?.badge) {
        return getOfficerDutyState(officer.badge).dutyStartTime;
      }
      return 0;
    } catch {
      return 0;
    }
  });

  // Ticker for real-time duty duration and auto-sync
  const [, setTimeTicker] = useState<number>(Date.now());
  useEffect(() => {
    const interval = setInterval(() => setTimeTicker(Date.now()), 1000);
    return () => clearInterval(interval);
  }, []);

  // Auto-connect Discord bot gateway on startup if token is configured (keeps bot online & green 24/7)
  useEffect(() => {
    try {
      const botCfg = getSavedDiscordBotConfig();
      if (botCfg.botToken && botCfg.botToken.trim()) {
        startDiscordBotGateway(botCfg.botToken.trim()).catch(() => {});
      }
    } catch {}
  }, []);

  // Auto-sync DPO Buronan & DMV Citizen integrity on startup
  useEffect(() => {
    try {
      synchronizeDpoAndDmvIntegrity();
    } catch {}
  }, []);

  const [isDutyModalOpen, setIsDutyModalOpen] = useState(false);
  const [isWebhookModalOpen, setIsWebhookModalOpen] = useState(false);
  const [webhookModalInitialTab, setWebhookModalInitialTab] = useState<'case' | 'duty' | 'promotion' | 'warning' | 'discharge' | 'pinReset' | 'roster' | 'detective' | 'bolo' | 'impound' | 'vault' | 'destruction' | 'document' | 'botDm'>('case');
  const [isAuthorityPinModalOpen, setIsAuthorityPinModalOpen] = useState(false);
  const [isPinResetAuditModalOpen, setIsPinResetAuditModalOpen] = useState(false);
  const [isOtpGeneratorModalOpen, setIsOtpGeneratorModalOpen] = useState(false);
  const [otpModalDefaultModule, setOtpModalDefaultModule] = useState<ModuleAccessKey>('VAULT');
  const [pendingPinCount, setPendingPinCount] = useState<number>(() => getPendingPinResetCount());
  const [authorityPinConfig, setAuthorityPinConfig] = useState<AuthorityPinConfig>(() => getAuthorityPinConfig());
  const [pinTimeRemaining, setPinTimeRemaining] = useState(() => formatRemainingTime(authorityPinConfig.expiresAt));

  // Dynamic Website Logo & Department Identity Branding
  const [branding, setBranding] = useState<DepartmentBrandingConfig>(() => getCustomBranding());
  const [isBrandingModalOpen, setIsBrandingModalOpen] = useState(false);
  const [isRecruitmentPortalModalOpen, setIsRecruitmentPortalModalOpen] = useState(false);
  const [isExportAttendanceModalOpen, setIsExportAttendanceModalOpen] = useState(false);
  const [isReleaseModalOpen, setIsReleaseModalOpen] = useState(false);
  const [isPingModalOpen, setIsPingModalOpen] = useState(false);
  const [isSampModalOpen, setIsSampModalOpen] = useState(false);

  // Coming Soon & Pre-Launch Developer Lockout State
  const [comingSoonConfig, setComingSoonConfig] = useState<ComingSoonConfig>(() => getComingSoonConfig());
  const [isDevBypass, setIsDevBypass] = useState<boolean>(() => isDeveloperBypassActive());
  const [previewNormalLogin, setPreviewNormalLogin] = useState<boolean>(false);
  const [isSaweriaModalOpen, setIsSaweriaModalOpen] = useState(false);
  const [saweriaCopied, setSaweriaCopied] = useState(false);
  const [devActionNotice, setDevActionNotice] = useState<string | null>(null);

  const showDevNotice = (message: string) => {
    setDevActionNotice(message);
    setTimeout(() => {
      setDevActionNotice(prev => (prev === message ? null : prev));
    }, 4500);
  };

  useEffect(() => {
    const handleComingSoonSync = () => {
      const latestCfg = getComingSoonConfig();
      setComingSoonConfig(latestCfg);
      if (latestCfg.isEnabled) {
        // Otomatis tendang keluar semua akun (baik HSPD maupun Government) ke tampilan Coming Soon
        const isBypass = isDeveloperBypassActive();
        try {
          const rawOfficer = localStorage.getItem(OFFICER_STORAGE_KEY);
          const activeProf = rawOfficer ? JSON.parse(rawOfficer) : null;
          if (!isBypass && !activeProf?.isDeveloper) {
            localStorage.removeItem(OFFICER_STORAGE_KEY);
            setCurrentOfficer(null);
            setIsDuty(false);
            setPreviewNormalLogin(false);
          }
        } catch {}
      }
    };
    const handleBypassSync = () => setIsDevBypass(isDeveloperBypassActive());

    window.addEventListener('hspd-coming-soon-updated', handleComingSoonSync);
    window.addEventListener('hspd-developer-bypass-updated', handleBypassSync);
    window.addEventListener('storage', (e) => {
      if (e.key === COMING_SOON_STORAGE_KEY) {
        handleComingSoonSync();
      }
    });

    return () => {
      window.removeEventListener('hspd-coming-soon-updated', handleComingSoonSync);
      window.removeEventListener('hspd-developer-bypass-updated', handleBypassSync);
      window.removeEventListener('storage', handleComingSoonSync);
    };
  }, []);

  // Pastikan akun non-developer langsung tertendang keluar jika Coming Soon aktif
  useEffect(() => {
    if (comingSoonConfig.isEnabled && !isDevBypass && !currentOfficer?.isDeveloper) {
      if (currentOfficer) {
        try {
          localStorage.removeItem(OFFICER_STORAGE_KEY);
        } catch {}
        setCurrentOfficer(null);
        setIsDuty(false);
        setPreviewNormalLogin(false);
      }
    }
  }, [comingSoonConfig.isEnabled, isDevBypass, currentOfficer]);

  // Dedicated Android / Mobile View Mode State & Auto-detection
  const [isAndroidMode, setIsAndroidMode] = useState<boolean>(() => {
    try {
      const saved = localStorage.getItem('hspd_preferred_view_mode_v1');
      if (saved === 'android') return true;
      if (saved === 'desktop') return false;
      if (typeof window !== 'undefined') {
        const isMobileUA = /Android|webOS|iPhone|iPad|iPod|BlackBerry|IEMobile|Opera Mini/i.test(navigator.userAgent);
        const isNarrow = window.innerWidth <= 768;
        return isMobileUA || isNarrow;
      }
    } catch {}
    return false;
  });

  const handleToggleViewMode = () => {
    setIsAndroidMode(prev => {
      const next = !prev;
      try {
        localStorage.setItem('hspd_preferred_view_mode_v1', next ? 'android' : 'desktop');
      } catch {}
      return next;
    });
  };

  useEffect(() => {
    return subscribeToBranding(cfg => setBranding(cfg));
  }, []);

  // Pembersihan otomatis agar webhook log-kasus tidak pernah terpakai sebagai webhook changelog
  useEffect(() => {
    try {
      const changelogHook = localStorage.getItem('hspd_changelog_webhook_url');
      const mainHook = localStorage.getItem('hspd_discord_webhook_url');
      if (changelogHook && (
        changelogHook === mainHook ||
        changelogHook.includes('1541925244602941562') ||
        changelogHook.includes('1541924088480669907')
      )) {
        localStorage.removeItem('hspd_changelog_webhook_url');
      }
    } catch {}
  }, []);

  // Keep superior heartbeat active so other sessions / requests know superior is online
  useEffect(() => {
    if (currentOfficer && isSupervisorOrAbove(currentOfficer.rank)) {
      touchSuperiorHeartbeat(currentOfficer);
      const interval = setInterval(() => {
        touchSuperiorHeartbeat(currentOfficer);
      }, 10000);
      return () => clearInterval(interval);
    }
  }, [currentOfficer]);

  // Sync pending PIN reset requests count
  useEffect(() => {
    const updateCount = () => {
      setPendingPinCount(getPendingPinResetCount());
    };
    updateCount();
    const interval = setInterval(updateCount, 2500);
    window.addEventListener('storage', updateCount);
    return () => {
      clearInterval(interval);
      window.removeEventListener('storage', updateCount);
    };
  }, []);

  // Sync authority PIN config on timer tick
  useEffect(() => {
    const fresh = getAuthorityPinConfig();
    setAuthorityPinConfig(fresh);
    setPinTimeRemaining(formatRemainingTime(fresh.expiresAt));

    const interval = setInterval(() => {
      const current = getAuthorityPinConfig();
      setAuthorityPinConfig(current);
      setPinTimeRemaining(formatRemainingTime(current.expiresAt));
    }, 1000);

    return () => clearInterval(interval);
  }, []);

  const [activeNav, setActiveNav] = useState<'calc' | 'dmv' | 'divisions' | 'forensics' | 'documents' | 'detective' | 'traffic' | 'vault' | 'destruction' | 'megaphone' | 'rp' | 'sop' | 'history' | 'roster' | 'settings' | 'gov_roster' | 'gov_suite' | 'gov_settings' | 'citizen_portal' | 'dispatch' | 'dev_monitor' | 'bonus'>('calc');
  const [govRosterCount, setGovRosterCount] = useState<number>(() => getGovernmentRoster().length);

  // Subscribe to government roster updates
  useEffect(() => {
    const handleSwitchGovHub = () => {
      setActiveNav('gov_suite');
    };
    window.addEventListener('switch-to-government-hub', handleSwitchGovHub);

    const handleSwitchBonusHub = () => {
      setActiveNav('bonus');
    };
    window.addEventListener('switch-to-bonus-hub', handleSwitchBonusHub);

    const unsub = subscribeToGovernmentRoster(updated => {
      setGovRosterCount(updated.length);
    });

    return () => {
      window.removeEventListener('switch-to-government-hub', handleSwitchGovHub);
      window.removeEventListener('switch-to-bonus-hub', handleSwitchBonusHub);
      unsub();
    };
  }, []);

  const [records, setRecords] = useState<ArrestRecord[]>(() => {
    try {
      const saved = localStorage.getItem(STORAGE_KEY);
      return saved ? JSON.parse(saved) : [];
    } catch {
      return [];
    }
  });

  // Detective Cases State
  const [detectiveCases, setDetectiveCases] = useState<DetectiveCase[]>(() => getSavedDetectiveCases());

  // BOLO Alerts State
  const [boloList, setBoloList] = useState<BoloAlert[]>(() => getSavedBoloAlerts());

  // Impound Records State
  const [impoundList, setImpoundList] = useState<ImpoundRecord[]>(() => getSavedImpounds());

  // Persist detective cases
  const handleSaveDetectiveCase = (updatedCase: DetectiveCase) => {
    setDetectiveCases(prev => {
      const updated = prev.map(c => c.id === updatedCase.id ? updatedCase : c);
      saveDetectiveCases(updated);
      return updated;
    });
  };

  const handleCreateDetectiveCase = (newCase: DetectiveCase) => {
    setDetectiveCases(prev => {
      const updated = [newCase, ...prev];
      saveDetectiveCases(updated);
      return updated;
    });
  };

  const handleDeleteDetectiveCase = (caseId: string) => {
    setDetectiveCases(prev => {
      const updated = prev.filter(c => c.id !== caseId);
      saveDetectiveCases(updated);
      return updated;
    });
    deleteFromFirestore('DETECTIVE_CASES', caseId).catch(() => {});
  };

  // Persist BOLO alerts
  const handleSaveBoloAlerts = (newList: BoloAlert[]) => {
    setBoloList(newList);
    saveBoloAlerts(newList);
  };

  // Persist Impound records
  const handleSaveImpoundRecords = (newList: ImpoundRecord[]) => {
    setImpoundList(newList);
    saveImpounds(newList);
  };

  // Traffic Citations (Tilang) State
  const [trafficCitations, setTrafficCitations] = useState<TrafficCitationRecord[]>(() => getSavedTrafficCitations());
  const handleSaveTrafficCitations = (newList: TrafficCitationRecord[]) => {
    setTrafficCitations(newList);
    saveTrafficCitations(newList);
  };

  useEffect(() => {
    const handleCitationsUpdated = () => {
      setTrafficCitations(getSavedTrafficCitations());
    };
    window.addEventListener('hspd-traffic-citations-updated', handleCitationsUpdated);
    return () => window.removeEventListener('hspd-traffic-citations-updated', handleCitationsUpdated);
  }, []);

  // Track initial mount to avoid spamming Firestore writes on page load
  const isRosterFirstMount = useRef(true);
  const isRecordsFirstMount = useRef(true);
  const subNavRef = useRef<HTMLDivElement>(null);

  // Persist roster to local storage immediately without heavy recurring cloud rewrites
  useEffect(() => {
    try {
      localStorage.setItem(ROSTER_STORAGE_KEY, JSON.stringify(roster));
      localStorage.setItem('hspd_roster_database_v3', JSON.stringify(roster));
      localStorage.setItem('hspd_roster_database_v2', JSON.stringify(roster));
    } catch (e) {
      console.error('Failed to persist roster database', e);
    }
  }, [roster]);

  // Firebase Cloud Database live sync status
  const [firebaseSync, setFirebaseSync] = useState<FirebaseSyncStatus>({
    connected: false,
    lastSyncTime: null,
    pendingCount: 0,
    error: null
  });

  // Init Firebase Realtime Engine on app load
  useEffect(() => {
    initRealtimeFirebaseSync();
    const unsub = subscribeToSyncStatus((status) => {
      setFirebaseSync(status);
    });

    // Listen to real-time events triggered by Firestore sync
    const handleRemoteRoster = (e: any) => {
      try {
        if (e && e.detail && Array.isArray(e.detail) && e.detail.length > 0) {
          const merged = mergeWithOfficialRoster(e.detail);
          const detailStr = JSON.stringify(merged);
          setRoster(prev => (JSON.stringify(prev) === detailStr ? prev : merged));
        } else {
          const raw = localStorage.getItem(ROSTER_STORAGE_KEY) || localStorage.getItem('hspd_roster_database_v3');
          if (raw) {
            const parsed = JSON.parse(raw);
            if (Array.isArray(parsed) && parsed.length > 0) {
              const merged = mergeWithOfficialRoster(parsed);
              setRoster(prev => (JSON.stringify(prev) === JSON.stringify(merged) ? prev : merged));
            }
          }
        }
      } catch (e) {}
    };

    const handleRemoteRecords = (e: any) => {
      try {
        if (e && e.detail && Array.isArray(e.detail)) {
          const detailStr = JSON.stringify(e.detail);
          setRecords(prev => (JSON.stringify(prev) === detailStr ? prev : e.detail));
        } else {
          const raw = localStorage.getItem(STORAGE_KEY);
          if (raw) {
            const parsed = JSON.parse(raw);
            if (Array.isArray(parsed)) {
              setRecords(prev => (JSON.stringify(prev) === raw ? prev : parsed));
            }
          }
        }
      } catch (e) {}
    };

    const handleRemoteCases = () => {
      const fresh = getSavedDetectiveCases();
      setDetectiveCases(prev => (JSON.stringify(prev) === JSON.stringify(fresh) ? prev : fresh));
    };

    const handleRemoteBolo = () => {
      const fresh = getSavedBoloAlerts();
      setBoloList(prev => (JSON.stringify(prev) === JSON.stringify(fresh) ? prev : fresh));
    };

    const handleRemoteImpound = () => {
      const fresh = getSavedImpounds();
      setImpoundList(prev => (JSON.stringify(prev) === JSON.stringify(fresh) ? prev : fresh));
    };

    window.addEventListener('hspd-roster-updated', handleRemoteRoster);
    window.addEventListener('hspd-records-updated', handleRemoteRecords);
    window.addEventListener('hspd-detective-cases-updated', handleRemoteCases);
    window.addEventListener('hspd-bolo-updated', handleRemoteBolo);
    window.addEventListener('hspd-impound-updated', handleRemoteImpound);

    return () => {
      unsub();
      window.removeEventListener('hspd-roster-updated', handleRemoteRoster);
      window.removeEventListener('hspd-records-updated', handleRemoteRecords);
      window.removeEventListener('hspd-detective-cases-updated', handleRemoteCases);
      window.removeEventListener('hspd-bolo-updated', handleRemoteBolo);
      window.removeEventListener('hspd-impound-updated', handleRemoteImpound);
    };
  }, []);

  // Persist arrest records and sync to Firestore
  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(records));
      if (isRecordsFirstMount.current) {
        isRecordsFirstMount.current = false;
        return;
      }
      const timeout = setTimeout(() => {
        syncCollectionWithFirestore('ARREST_RECORDS', records || []).catch(() => {});
      }, 500);
      return () => clearTimeout(timeout);
    } catch (e) {
      console.error('Failed to persist arrest records', e);
    }
  }, [records]);

  // Live synchronizer for multi-officer duty changes
  useEffect(() => {
    const handleDutyEvent = () => {
      if (currentOfficer) {
        const fresh = getOfficerDutyState(currentOfficer.badge, roster, currentOfficer.name);
        setIsDuty(fresh.isDuty);
        setDutyStartTime(fresh.dutyStartTime);
      }
    };
    window.addEventListener('hspd-officer-duty-changed', handleDutyEvent);
    window.addEventListener('storage', handleDutyEvent);
    return () => {
      window.removeEventListener('hspd-officer-duty-changed', handleDutyEvent);
      window.removeEventListener('storage', handleDutyEvent);
    };
  }, [currentOfficer, roster]);

  // Save duty state strictly isolated per officer (other officers remain unaffected)
  const handleDutyStatusChanged = (newDutyState: boolean, newDutyStartTime: number, statusCode?: string) => {
    setIsDuty(newDutyState);
    setDutyStartTime(newDutyStartTime);
    if (currentOfficer) {
      saveOfficerDutyState(
        currentOfficer.badge, 
        newDutyState, 
        newDutyStartTime, 
        statusCode,
        currentOfficer.name
      );
      const updatedOfficer: OfficerProfile = {
        ...currentOfficer,
        isDuty: newDutyState,
        dutyStartTime: newDutyStartTime,
        dutyStatus: (statusCode || (newDutyState ? '10-8' : '10-7')) as any
      };
      setCurrentOfficer(updatedOfficer);
      try {
        localStorage.setItem(OFFICER_STORAGE_KEY, JSON.stringify(updatedOfficer));
      } catch (e) {
        console.error(e);
      }

      // Also update in-memory roster for THIS officer only
      setRoster(prev => prev.map(a => {
        const aBadge = (a.badge || '').toLowerCase().trim();
        const curBadge = (currentOfficer.badge || '').toLowerCase().trim();
        const aName = (a.name || '').toLowerCase().trim();
        const curName = (currentOfficer.name || '').toLowerCase().trim();
        const isMatch = (aBadge && curBadge && aBadge === curBadge) || (aName && curName && aName === curName);
        if (isMatch) {
          return {
            ...a,
            isDuty: newDutyState,
            dutyStartTime: newDutyStartTime,
            dutyStatus: (statusCode || (newDutyState ? '10-8' : '10-7')) as any
          };
        }
        return a;
      }));
    }
  };

  // Real-time synchronization with GTA SA-MP MoonLoader
  // Jika petugas ketik /duty di game GTA SA-MP, web langsung otomatis berpindah status dinas
  useEffect(() => {
    if (!currentOfficer?.badge) return;
    let isMounted = true;

    const checkSampDuty = async () => {
      try {
        const badgeParam = encodeURIComponent(currentOfficer.badge);
        const nameParam = encodeURIComponent(currentOfficer.name || '');
        const res = await fetch(buildApiUrl(`/api/samp/duty-status?badge=${badgeParam}&name=${nameParam}`));
        if (!res.ok) return;
        const data = await res.json();
        if (!isMounted || !data.found) return;

        // Check if in-game SA-MP state is newer and different
        const sampUpdated = Number(data.updatedAt || 0);
        const lastSeenSync = Number(sessionStorage.getItem('hspd_samp_synced_at') || '0');
        if (sampUpdated > lastSeenSync && data.isDuty !== isDuty) {
          sessionStorage.setItem('hspd_samp_synced_at', String(sampUpdated));
          handleDutyStatusChanged(data.isDuty, data.dutyStartTime, data.dutyStatus);
        }
      } catch {
        // Silent fallback for offline
      }
    };

    const interval = setInterval(checkSampDuty, 5000);
    return () => {
      isMounted = false;
      clearInterval(interval);
    };
  }, [currentOfficer?.badge, currentOfficer?.name, isDuty]);

  // Save officer to localStorage and load their individual duty state
  const handleLogin = (officer: OfficerProfile) => {

    if (officer.isDeveloper) {
      setActiveNav('dev_monitor' as any);
    } else {
      const isGov = officer.accountType === 'GOVERNMENT' || isGovernmentRank(officer.rank);
      if (isGov) {
        setActiveNav('documents');
      }
    }
    const dutyState = getOfficerDutyState(officer.badge, roster, officer.name);
    setIsDuty(dutyState.isDuty);
    setDutyStartTime(dutyState.dutyStartTime);
    const enrichedOfficer: OfficerProfile = {
      ...officer,
      isDuty: dutyState.isDuty,
      dutyStartTime: dutyState.dutyStartTime,
      dutyStatus: dutyState.dutyStatus
    };
    setCurrentOfficer(enrichedOfficer);
    try {
      localStorage.setItem(OFFICER_STORAGE_KEY, JSON.stringify(enrichedOfficer));
    } catch (e) {
      console.error(e);
    }
  };

  const handleLogout = () => {
    setCurrentOfficer(null);
    setIsDuty(false);
    setDutyStartTime(0);
    setIsDevBypass(false);
    setDeveloperBypass(false);
    setPreviewNormalLogin(false);
    exitDeveloperSession(false);
    try {
      localStorage.removeItem(OFFICER_STORAGE_KEY);
      localStorage.removeItem('hspd_developer_bypass_active_v1');
    } catch (e) {
      console.error(e);
    }
  };

  // Exit developer session:
  // If Coming Soon is OFF, user immediately sees the public login portal (OfficerLogin) for Polisi, Pemerintah & Warga
  // If Coming Soon is ON, user sees the Coming Soon screen
  const handleExitDeveloperMode = (forceLock = false) => {
    exitDeveloperSession(forceLock);
    setIsDevBypass(false);
    setDeveloperBypass(false);
    setCurrentOfficer(null);
    setPreviewNormalLogin(false);
    try {
      localStorage.removeItem(OFFICER_STORAGE_KEY);
      localStorage.removeItem('hspd_developer_bypass_active_v1');
    } catch (e) {
      console.error(e);
    }
  };

  const handleRegisterOfficer = (newAccount: OfficerAccount) => {
    // 0. Ensure officer is not rejected by any historical discharge records
    restoreDischargedOfficer(newAccount.badge);
    restoreDischargedOfficer(newAccount.name);
    if (newAccount.id) restoreDischargedOfficer(newAccount.id);

    const cleanAccount: OfficerAccount = {
      ...newAccount,
      pin: newAccount.pin ? String(newAccount.pin).trim() : '10-4',
      _updatedAt: Date.now()
    };

    setRoster(prev => {
      const exists = prev.some(a => isSameOfficerAccount(a, cleanAccount));
      const next = exists
        ? prev.map(a => isSameOfficerAccount(a, cleanAccount) ? cleanAccount : a)
        : [cleanAccount, ...prev];

      // Instant local persistence across all storage keys & broadcast event
      saveRosterToStorage(next);
      return next;
    });

    // Explicitly update PIN registry
    if (cleanAccount.pin) {
      updateOfficerPinInRoster(cleanAccount.badge, cleanAccount.pin, cleanAccount.name);
    }

    // Direct push to Cloud Firestore
    pushToFirestore('ROSTER', cleanAccount, cleanAccount.id).catch(() => {});

    // Sync to backend Discord Bot & Roster database
    fetch(buildApiUrl('/api/discord/register-officer'), {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        icName: cleanAccount.name,
        pin: cleanAccount.pin,
        badge: cleanAccount.badge,
        rank: cleanAccount.rank,
        division: cleanAccount.division,
        phone: cleanAccount.phone,
        promotedBy: cleanAccount.promotedBy,
        discordUsername: cleanAccount.discordTag?.replace(/^@/, '') || cleanAccount.name,
        discordUserId: cleanAccount.discordTag?.match(/\d{17,20}/)?.[0] || cleanAccount.discordTag || ''
      })
    }).catch(err => {
      console.warn('[RosterSync] Server registration sync notice:', err);
    });
  };

  const handleUpdateOfficerPin = (badgeOrName: string, newPin: string): boolean => {
    let updated = false;
    const trimmedPin = newPin.trim();
    if (!trimmedPin) return false;

    // 1. Persist canonical update to storage, central PIN registry, and Firestore
    updateOfficerPinInRoster(badgeOrName, trimmedPin);

    // 2. Update React App state
    setRoster(prev => {
      const nextRoster = prev.map(a => {
        if (
          isSameOfficerAccount(a, { badge: badgeOrName, name: badgeOrName }) ||
          isOfficerMatch(a, badgeOrName)
        ) {
          updated = true;
          return { ...a, pin: trimmedPin, _updatedAt: Date.now() };
        }
        return a;
      });

      if (updated) {
        try {
          const serialized = JSON.stringify(nextRoster);
          localStorage.setItem(ROSTER_STORAGE_KEY, serialized);
          localStorage.setItem('hspd_roster_database_v3', serialized);
          localStorage.setItem('hspd_roster_database_v2', serialized);
          localStorage.setItem('hspd_roster_accounts_v1', serialized);
        } catch (e) {}
      }

      return nextRoster;
    });

    // 3. If currently logged in officer PIN changed, update state
    if (currentOfficer && (isOfficerMatch(currentOfficer as any, badgeOrName) || currentOfficer.badge === badgeOrName || currentOfficer.name === badgeOrName)) {
      const updatedProfile = { ...currentOfficer, pin: trimmedPin };
      setCurrentOfficer(updatedProfile);
      try {
        localStorage.setItem(OFFICER_STORAGE_KEY, JSON.stringify(updatedProfile));
      } catch (e) {}
    }

    return updated;
  };

  const handleUpdateOfficer = (updated: OfficerAccount, originalOfficer?: OfficerAccount) => {
    // 1. Run canonical update across storage, cloud, and duty
    const result = updateOfficerAccountInRoster(updated, originalOfficer);
    
    // 2. Update React state immediately
    setRoster(result.updatedRoster);

    // 3. If updated officer is the currently logged in officer, sync active profile session
    if (currentOfficer) {
      const isCurrent = 
        (originalOfficer && isSameOfficerAccount(currentOfficer as any, originalOfficer)) ||
        isSameOfficerAccount(currentOfficer as any, updated) ||
        (currentOfficer.name && updated.name && currentOfficer.name.toLowerCase().trim() === updated.name.toLowerCase().trim());
      
      if (isCurrent) {
        const synced: OfficerProfile = {
          ...currentOfficer,
          name: updated.name || currentOfficer.name,
          badge: updated.badge || currentOfficer.badge,
          rank: updated.rank,
          division: updated.division
        };
        setCurrentOfficer(synced);
        try {
          localStorage.setItem(OFFICER_STORAGE_KEY, JSON.stringify(synced));
        } catch (e) {
          console.error(e);
        }
      }
    }
  };

  const handleDeleteOfficer = (officerId: string, reason?: string, deletingOfficerObj?: OfficerAccount) => {
    // 1. Find the officer object to get full details (id, badge, name, rank, division)
    const target = deletingOfficerObj || roster.find(a => 
      (officerId && a.id === officerId) || 
      isSameOfficerAccount(a, { id: officerId, badge: officerId, name: officerId })
    );

    const badge = target?.badge || officerId;
    const name = target?.name || officerId;
    const rank = target?.rank;
    const division = target?.division;

    // 2. Persist to Discharged Officers registry so mergeWithOfficialRoster NEVER resurrects them
    recordOfficerDischarge({
      id: target?.id || officerId || `discharged_${Date.now()}`,
      badge,
      name,
      rank,
      division,
      reason: reason || 'Diberhentikan dari dinas kepolisian (dipecat)',
      dischargedAt: Date.now(),
      dischargedBy: currentOfficer?.name || 'High Command',
      dischargedByBadge: currentOfficer?.badge || '#001',
      dischargedByRank: currentOfficer?.rank || 'HIGH COMMAND'
    });

    // 3. Remove officer from state
    let nextRoster: OfficerAccount[] = [];
    setRoster(prev => {
      const next = prev.filter(a => {
        if (target && isSameOfficerAccount(a, target)) return false;
        if (officerId && a.id === officerId) return false;
        return true;
      });
      nextRoster = next;
      try {
        const serialized = JSON.stringify(next);
        localStorage.setItem(ROSTER_STORAGE_KEY, serialized);
        localStorage.setItem('hspd_roster_database_v5', serialized);
        localStorage.setItem('hspd_roster_database_v4', serialized);
        localStorage.setItem('hspd_roster_database_v3', serialized);
        localStorage.setItem('hspd_roster_database_v2', serialized);
      } catch {}
      return next;
    });

    // 4. Thoroughly purge officer from Cloud Firestore across all document IDs, aliases, and duty registries
    purgeOfficerFromCloud({
      id: target?.id || officerId,
      badge,
      name
    }).catch(() => {});

    // Force push the remaining roster to Cloud Firestore immediately to overwrite cloud state
    setTimeout(() => {
      syncCollectionWithFirestore('ROSTER', nextRoster, true).catch(() => {});
    }, 120);

    // 5. If this was the current logged in officer, log them out immediately
    if (currentOfficer && target && isSameOfficerAccount(currentOfficer as any, target)) {
      handleLogout();
    }
  };

  // Purge all non-atasan officers from CAD database and Cloud Firestore
  const handlePurgeNonAtasanOfficers = async () => {
    const atasanOnly = roster.filter(o => isAtasanRank(o.rank));
    const merged = mergeWithOfficialRoster(atasanOnly.length > 0 ? atasanOnly : HSPD_OFFICIAL_ROSTER);
    setRoster(merged);
    try {
      const serialized = JSON.stringify(merged);
      localStorage.setItem(ROSTER_STORAGE_KEY, serialized);
      localStorage.setItem('hspd_roster_database_v5', serialized);
      localStorage.setItem('hspd_roster_database_v4', serialized);
      localStorage.setItem('hspd_roster_database_v3', serialized);
      localStorage.setItem('hspd_roster_database_v2', serialized);
      localStorage.setItem('hspd_atasan_only_purged_v2', 'true');
    } catch {}

    await purgeAllNonAtasanFromCloud();
    await syncCollectionWithFirestore('ROSTER', merged, true);
  };

  const handleSaveRecord = (newRecord: Omit<ArrestRecord, 'id' | 'timestamp'>) => {
    const record: ArrestRecord = {
      ...newRecord,
      id: `arr-${Date.now()}-${Math.random().toString(36).substr(2, 5)}`,
      timestamp: Date.now()
    };
    setRecords(prev => [record, ...prev]);
    pushToFirestore('ARREST_RECORDS', record).catch(() => {});
  };

  const handleDeleteRecord = (id: string) => {
    setRecords(prev => prev.filter(r => r.id !== id));
    deleteFromFirestore('ARREST_RECORDS', id).catch(() => {});
  };

  const handleClearAllRecords = () => {
    if (window.confirm('Hapus seluruh riwayat penindakan yang tersimpan?')) {
      setRecords([]);
      syncCollectionWithFirestore('ARREST_RECORDS', [], true).catch(() => {});
    }
  };

  const handleImportRecords = (importedRecords: ArrestRecord[]) => {
    setRecords(prev => {
      const existingIds = new Set(prev.map(r => r.id));
      const newItems = importedRecords.filter(r => !existingIds.has(r.id));
      return [...newItems, ...prev];
    });
  };

  // Guard: if current logged-in officer is Government, restrict to government suite, documents, dmv, history, and gov_roster
  useEffect(() => {
    if (currentOfficer) {
      if (activeNav === 'dev_monitor') return; // Developer monitor is accessible
      const isGov = currentOfficer.accountType === 'GOVERNMENT' || isGovernmentRank(currentOfficer.rank);
      if (isGov) {
        const allowedGovTabs = ['gov_suite', 'documents', 'dmv', 'history', 'gov_roster', 'gov_settings', 'citizen_portal', 'dev_monitor', 'bonus'];
        if (!allowedGovTabs.includes(activeNav)) {
          setActiveNav('gov_suite');
        }
      } else {
        if (activeNav === 'gov_roster' || activeNav === 'gov_suite') {
          setActiveNav('calc');
        } else if (!isOfficerHighRank(currentOfficer.rank) && !isSupervisorOrAbove(currentOfficer.rank) && !isAtasanRank(currentOfficer.rank) && !currentOfficer.isDeveloper) {
          if (activeNav === 'settings' || activeNav === 'roster' || activeNav === 'bonus') {
            setActiveNav('calc');
          }
        }
      }
    }
  }, [currentOfficer, activeNav]);

  // Tampilan Coming Soon (Aktif jika mode Coming Soon dikunci dari konsol pengembang)
  if (comingSoonConfig.isEnabled && !isDevBypass && !currentOfficer?.isDeveloper) {
    return (
      <ComingSoonPortal 
        onBypassSuccess={(devProfile) => {
          setIsDevBypass(true);
          setDeveloperBypass(true);
          if (devProfile) {
            handleLogin(devProfile);
          } else {
            const defaultDev: OfficerProfile = {
              name: 'Lead System Developer',
              badge: '#DEV-001',
              rank: 'CHIEF OF POLICE [CHIEF]',
              division: 'EXECUTIVE',
              loginTime: Date.now(),
              accountType: 'POLICE',
              isDeveloper: true,
              isDuty: true,
              dutyStartTime: Date.now(),
              dutyStatus: '10-8'
            };
            handleLogin(defaultDev);
          }
        }}
      />
    );
  }

  // If no officer logged in, show Login / Register Portal
  if (!currentOfficer) {
    return (
      <OfficerLogin 
        onLogin={handleLogin} 
        roster={roster}
        onRegisterOfficer={handleRegisterOfficer}
        onUpdateOfficerPin={handleUpdateOfficerPin}
      />
    );
  }

  const isHighRank = isOfficerHighRank(currentOfficer.rank);
  const isSupervisor = isSupervisorOrAbove(currentOfficer.rank);
  const isGovernment = currentOfficer.accountType === 'GOVERNMENT' || isGovernmentRank(currentOfficer.rank);
  const isAtasan = isHighRank || isSupervisor || isAtasanRank(currentOfficer.rank);
  const hasFullAccess = isHighRank || isSupervisor || isGovernment;

  // Time on duty formatted
  const elapsedDutyMinutes = (isDuty && dutyStartTime > 0) ? Math.floor((Date.now() - dutyStartTime) / 60000) : 0;
  const elapsedDutyHours = Math.floor(elapsedDutyMinutes / 60);
  const remMinutes = elapsedDutyMinutes % 60;
  const dutyDurationStr = `${elapsedDutyHours > 0 ? `${elapsedDutyHours}j ` : ''}${remMinutes}m`;

  return (
    <div className="min-h-screen bg-[#0D0F14] text-gray-300 font-sans text-xs flex flex-col antialiased selection:bg-blue-600 selection:text-white relative">
      {/* Developer Mode Floating Control Bar when Coming Soon or developer session active */}
      {(isDevBypass || currentOfficer?.isDeveloper) && (
        <div className="sticky top-0 z-50">
          <div className="bg-gradient-to-r from-amber-950 via-[#0B0E15] to-amber-950 border-b border-amber-500/70 px-4 py-2 flex flex-wrap items-center justify-between text-xs font-mono text-amber-300 shadow-2xl">
          <div className="flex items-center gap-2">
            <span className="w-2.5 h-2.5 rounded-full bg-emerald-400 animate-ping" />
            <span className="font-black tracking-wider uppercase flex items-center gap-1.5 text-white">
              <Terminal className="w-4 h-4 text-amber-400" />
              MODE PENGEMBANG WEB AKTIF
            </span>
            <span className="text-[10px] px-2 py-0.5 rounded border border-emerald-500/70 bg-emerald-950/80 text-emerald-300 font-bold">
              🟢 SISTEM ONLINE & TERBUKA PENUH
            </span>
          </div>

          <div className="flex items-center gap-2 flex-wrap mt-1 sm:mt-0">
            {/* View Mode Switcher: Mode Pengembangan vs Mode Normal vs Preview Login */}
            <div className="flex items-center bg-black/60 p-0.5 rounded-xl border border-amber-500/60 shadow-inner">
              <button
                type="button"
                onClick={() => {
                  setPreviewNormalLogin(false);
                  setActiveNav('dev_monitor');
                }}
                className={`px-3 py-1.5 rounded-lg text-[11px] font-bold font-mono transition flex items-center gap-1.5 cursor-pointer ${
                  activeNav === 'dev_monitor' && !previewNormalLogin
                    ? 'bg-gradient-to-r from-amber-500 to-yellow-400 text-black shadow font-black'
                    : 'text-amber-300/80 hover:text-white hover:bg-white/10'
                }`}
                title="Beralih ke Tampilan Konsol & Perkakas Pengembang (Developer Workspace)"
              >
                <Terminal className="w-3.5 h-3.5" />
                <span>Mode Pengembangan</span>
              </button>

              <button
                type="button"
                onClick={() => {
                  setPreviewNormalLogin(false);
                  if (activeNav === 'dev_monitor') {
                    setActiveNav('calc');
                  }
                }}
                className={`px-3 py-1.5 rounded-lg text-[11px] font-bold font-mono transition flex items-center gap-1.5 cursor-pointer ${
                  activeNav !== 'dev_monitor' && !previewNormalLogin
                    ? 'bg-gradient-to-r from-blue-600 to-indigo-600 text-white shadow font-black'
                    : 'text-blue-300/80 hover:text-white hover:bg-white/10'
                }`}
                title="Beralih ke Tampilan Normal (MDC Kepolisian / Dokumen / Layanan Warga)"
              >
                <User className="w-3.5 h-3.5" />
                <span>Mode Normal</span>
              </button>

              <button
                type="button"
                onClick={() => setPreviewNormalLogin(prev => !prev)}
                className={`px-2.5 py-1.5 rounded-lg text-[10px] font-bold font-mono transition flex items-center gap-1 cursor-pointer ${
                  previewNormalLogin
                    ? 'bg-emerald-600 text-white shadow font-black'
                    : 'text-gray-400 hover:text-gray-200 hover:bg-white/5'
                }`}
                title="Pratinjau Halaman Terminal Login Publik"
              >
                <LogIn className="w-3 h-3" />
                <span>{previewNormalLogin ? 'Tutup Login' : 'Preview Login'}</span>
              </button>
            </div>

            {/* Direct button: Ke Halaman Login Publik (Seperti di Gambar) */}
            <button
              type="button"
              id="btn-inspect-login-toggle"
              onClick={() => {
                setPreviewNormalLogin(prev => {
                  const nextState = !prev;
                  showDevNotice(
                    nextState 
                      ? '🖥️ Membuka Tampilan Halaman Portal Login Terminal Dinas (Sesuai Gambar Dokumen).'
                      : '🔄 Menutup Pratinjau Login & kembali ke Workspace Pengembang.'
                  );
                  return nextState;
                });
              }}
              className={`px-3 py-1.5 rounded-lg text-white font-bold text-[11px] font-mono flex items-center gap-1.5 shadow transition cursor-pointer active:scale-95 ${
                previewNormalLogin
                  ? 'bg-gradient-to-r from-teal-500 to-emerald-500 ring-2 ring-emerald-300 shadow-emerald-950/80 font-black'
                  : 'bg-gradient-to-r from-emerald-600 to-teal-600 hover:from-emerald-500 hover:to-teal-500'
              }`}
              title="Beralih langsung ke Halaman Login Terminal Dinas (Sesuai Gambar Dokumen)"
            >
              <LogIn className="w-3.5 h-3.5" />
              <span>{previewNormalLogin ? 'Tutup Portal Login' : 'Portal Login (Seperti Gambar)'}</span>
              {previewNormalLogin && (
                <span className="w-2 h-2 rounded-full bg-white animate-pulse" />
              )}
            </button>

            {/* Saweria Donation button */}
            <button
              type="button"
              id="btn-saweria-donate"
              onClick={() => {
                try {
                  window.open(SAWERIA_DONATION_URL, '_blank', 'noopener,noreferrer');
                } catch {}
                setIsSaweriaModalOpen(true);
                showDevNotice('☕ Membuka laman Saweria: saweria.co/LinuxStore');
              }}
              className="px-2.5 py-1.5 rounded-lg bg-gradient-to-r from-amber-500 to-yellow-400 hover:from-amber-400 hover:to-yellow-300 text-black font-black text-[11px] flex items-center gap-1 shadow transition active:scale-95 cursor-pointer"
              title="Donasi & Dukung Pengembang Website di Saweria"
            >
              <Coffee className="w-3.5 h-3.5" />
              <span>Donasi (Saweria)</span>
              <ExternalLink className="w-3 h-3" />
            </button>

            {/* Toggle Coming Soon ON/OFF */}
            <button
              type="button"
              id="btn-toggle-coming-soon"
              onClick={() => {
                const nextState = !comingSoonConfig.isEnabled;
                const updated: ComingSoonConfig = { ...comingSoonConfig, isEnabled: nextState };
                setComingSoonConfig(updated);
                saveComingSoonConfig(updated);
                if (nextState) {
                  showDevNotice('🔴 Mode Coming Soon AKTIF! Halaman publik sekarang terkunci ke tampilan Coming Soon.');
                } else {
                  showDevNotice('🟢 Mode Coming Soon DINONAKTIFKAN! Seluruh portal login polisi, pemerintah & layanan warga terbuka penuh.');
                }
              }}
              className={`px-3 py-1.5 rounded-lg font-bold text-[11px] font-mono border transition cursor-pointer flex items-center gap-1.5 shadow active:scale-95 ${
                comingSoonConfig.isEnabled 
                  ? 'bg-emerald-600 hover:bg-emerald-500 text-white border-emerald-400 shadow-emerald-950/80 animate-pulse' 
                  : 'bg-rose-600 hover:bg-rose-500 text-white border-rose-400'
              }`}
              title={comingSoonConfig.isEnabled ? 'Matikan Coming Soon dan buka website ke Halaman Login Publik' : 'Kunci website kembali ke Coming Soon'}
            >
              <Power className="w-3.5 h-3.5" />
              <span>{comingSoonConfig.isEnabled ? 'Matikan Coming Soon (Buka Publik)' : 'Aktifkan Coming Soon (Kunci)'}</span>
            </button>

            {/* Exit developer bypass */}
            <button
              type="button"
              id="btn-exit-dev-mode"
              onClick={() => {
                showDevNotice('🔒 Keluar dari sesi pengembang...');
                setTimeout(() => {
                  handleExitDeveloperMode(comingSoonConfig.isEnabled);
                }, 150);
              }}
              className="px-2.5 py-1.5 rounded-lg bg-rose-950/90 hover:bg-rose-900 border border-rose-600/80 text-rose-200 hover:text-white text-[11px] font-bold cursor-pointer transition flex items-center gap-1.5 shadow active:scale-95"
              title={comingSoonConfig.isEnabled ? 'Keluar dari mode pengembang dan kunci kembali website ke Coming Soon' : 'Keluar dari mode pengembang dan buka Halaman Login Publik'}
            >
              <Lock className="w-3.5 h-3.5 text-rose-400" />
              <span>{comingSoonConfig.isEnabled ? 'Kunci & Keluar Mode Dev' : 'Keluar Mode Dev'}</span>
            </button>
          </div>
        </div>

        {/* Floating Notification Toast for Dev Actions */}
        {devActionNotice && (
          <div className="bg-emerald-950/95 border-b border-emerald-500/80 px-4 py-2 text-xs font-mono text-emerald-100 flex items-center justify-between shadow-xl z-50 sticky top-[48px] animate-fadeIn">
            <span className="flex items-center gap-2 font-bold">
              <Sparkles className="w-3.5 h-3.5 text-yellow-300" />
              {devActionNotice}
            </span>
            <button 
              type="button" 
              onClick={() => setDevActionNotice(null)}
              className="px-2 py-0.5 rounded bg-emerald-900 hover:bg-emerald-800 text-white text-[10px] font-bold transition cursor-pointer"
            >
              Tutup ✕
            </button>
          </div>
        )}
      </div>
      )}

      {/* Dynamic Background Wallpaper with Custom Opacity and Blur */}
      {branding.backgroundWallpaper && (
        <div
          id="app-dynamic-wallpaper"
          className="fixed inset-0 pointer-events-none z-0 transition-all duration-300"
          style={{
            backgroundImage: `url(${branding.backgroundWallpaper})`,
            backgroundSize: branding.backgroundStyle === 'tile' ? 'auto' : (branding.backgroundStyle || 'cover'),
            backgroundRepeat: branding.backgroundStyle === 'tile' ? 'repeat' : 'no-repeat',
            backgroundPosition: 'center',
            opacity: branding.backgroundOpacity ?? 0.25,
            filter: branding.backgroundBlur ? `blur(${branding.backgroundBlur}px)` : 'none'
          }}
        />
      )}

      {/* Top Header & Navigation: Dedicated Developer Portal vs Preview Login vs Android MDT Mode vs Desktop Mode */}
      {previewNormalLogin ? (
        <div className="p-4 sm:p-6 max-w-7xl mx-auto w-full space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2 bg-blue-950/80 border border-blue-500/70 rounded-xl p-3 text-xs font-mono text-blue-200 shadow-xl">
            <div className="flex items-center gap-2">
              <span className="w-2.5 h-2.5 rounded-full bg-blue-400 animate-ping" />
              <span className="font-bold">Pratinjau Mode Normal: Halaman Login Terminal Dinas Kepolisian / Pemerintahan / Warga</span>
            </div>
            <button
              type="button"
              onClick={() => setPreviewNormalLogin(false)}
              className="px-3 py-1 rounded-lg bg-black/70 hover:bg-black border border-blue-400 text-white font-bold cursor-pointer transition active:scale-95 text-xs"
            >
              Tutup Pratinjau & Kembali
            </button>
          </div>
          <OfficerLogin
            onLogin={handleLogin}
            roster={roster}
            onRegisterOfficer={handleRegisterOfficer}
            onUpdateOfficerPin={handleUpdateOfficerPin}
          />
        </div>
      ) : currentOfficer?.isDeveloper && activeNav === 'dev_monitor' ? (
        <DeveloperWorkspacePortal
          currentOfficer={currentOfficer}
          onSwitchPortal={(portal) => {
            if (portal === 'POLICE') {
              setPreviewNormalLogin(false);
              setActiveNav('calc');
            } else if (portal === 'GOVERNMENT') {
              setPreviewNormalLogin(false);
              setActiveNav('gov_suite');
            } else if (portal === 'CITIZEN') {
              setPreviewNormalLogin(false);
              setActiveNav('citizen_portal');
            } else if (portal === 'LOGIN') {
              setPreviewNormalLogin(true);
              showDevNotice('🖥️ Membuka Tampilan Halaman Portal Login Terminal Dinas (Sesuai Gambar Dokumen).');
            }
          }}
          onLogout={() => handleExitDeveloperMode(comingSoonConfig.isEnabled)}
        />
      ) : (
        <>
          {isAndroidMode ? (
        <AndroidMdtView
          currentOfficer={currentOfficer}
          roster={roster}
          isDuty={isDuty}
          dutyStartTime={dutyStartTime}
          activeNav={activeNav}
          setActiveNav={setActiveNav}
          branding={branding}
          firebaseSync={firebaseSync}
          pendingPinCount={pendingPinCount}
          authorityPin={authorityPinConfig.currentPin}
          onOpenDutyModal={() => setIsDutyModalOpen(true)}
          onOpenBrandingModal={() => setIsBrandingModalOpen(true)}
          onOpenOtpModal={() => {
            setOtpModalDefaultModule('VAULT');
            setIsOtpGeneratorModalOpen(true);
          }}
          onOpenAuthorityPinModal={() => setIsAuthorityPinModalOpen(true)}
          onOpenWebhookModal={() => setIsWebhookModalOpen(true)}
          onOpenPinAuditModal={() => setIsPinResetAuditModalOpen(true)}
          onOpenExportAttendanceModal={() => setIsExportAttendanceModalOpen(true)}
          onOpenRecruitmentPortalModal={() => setIsRecruitmentPortalModalOpen(true)}
          onOpenReleaseModal={() => setIsReleaseModalOpen(true)}
          onLogout={handleLogout}
          viewMode={isAndroidMode ? 'android' : 'desktop'}
          onToggleViewMode={handleToggleViewMode}
          totalRecordsCount={records.length}
          totalDetectiveCasesCount={detectiveCases.length}
          totalBoloCount={boloList.length}
        />
      ) : (
        <>
          {/* Floating Dev Mode Inspection Bar */}
          {currentOfficer?.isDeveloper && activeNav !== 'dev_monitor' && (
            <div className="bg-emerald-950/95 border-b border-emerald-500/80 px-4 py-2 flex items-center justify-between text-xs font-mono text-emerald-200 sticky top-0 z-50 shadow-lg">
              <div className="flex items-center gap-2">
                <Terminal className="w-4 h-4 text-emerald-400 animate-pulse" />
                <span>
                  <strong>[MODE INSPEKSI PENGEMBANG]:</strong> Anda sedang menginspeksi antarmuka {isGovernment ? 'Pemerintahan / Balai Kota' : 'Kepolisian HSPD'}.
                </span>
              </div>
              <button
                type="button"
                id="btn-floating-return-dev"
                onClick={() => setActiveNav('dev_monitor')}
                className="px-3 py-1 bg-emerald-600 hover:bg-emerald-500 text-white font-bold rounded-md transition shadow flex items-center gap-1.5 cursor-pointer"
              >
                <span>💻 Kembali ke Konsol Pengembang</span>
              </button>
            </div>
          )}

          {/* Top High-Density Header Bar */}
          <header id="main-header" className="h-14 border-b border-gray-800 flex items-center px-4 justify-between bg-[#161B22]/95 backdrop-blur-md sticky top-0 z-40 shadow-xl">
            <div className="flex items-center gap-3">
              <div 
                className={`relative shrink-0 ${isAtasan && !isGovernment ? 'cursor-pointer group' : ''}`}
                onClick={() => {
                  if (isAtasan && !isGovernment) {
                    setIsBrandingModalOpen(true);
                  }
                }} 
                title={isGovernment ? "Lambang Resmi Dewan Pemerintahan Negara" : (isAtasan ? "Pengaturan Logo & Background (Khusus Atasan)" : `${branding.departmentName} Official Crest`)}
              >
                {isGovernment ? (
                  <div className="w-9 h-9 rounded-full bg-gradient-to-br from-amber-500/20 to-yellow-600/10 border border-amber-500 flex items-center justify-center text-amber-400 p-1 shadow-sm">
                    <Building2 className="w-5 h-5" />
                  </div>
                ) : (
                  <img
                    src={branding.logoUrl || HSPD_LOGO_URL}
                    alt={`${branding.departmentName} Official Crest`}
                    referrerPolicy="no-referrer"
                    className={`w-9 h-9 rounded-full object-contain drop-shadow-md border border-amber-500/40 bg-black/60 p-0.5 ${isAtasan ? 'group-hover:scale-105 transition' : ''}`}
                    onError={e => {
                      (e.target as HTMLImageElement).src = HSPD_LOGO_URL;
                    }}
                  />
                )}
                {isAtasan && !isGovernment && (
                  <div className="absolute -bottom-1 -right-1 z-20 bg-amber-500 text-black p-0.5 rounded-full border border-black text-[9px] group-hover:block transition" title="Ubah Logo & Background (Khusus Atasan)">
                    <Palette className="w-2 h-2" />
                  </div>
                )}
              </div>
              <div className="flex items-center gap-2">
                <div>
                  <div className="flex items-center gap-1.5">
                    {isGovernment ? (
                      <>
                        <span className="font-bold text-gray-100 text-sm tracking-tight">STATE GOVERNMENT <span className="text-amber-400">HIGHSTATE</span></span>
                        <span className="text-[9px] text-black font-mono bg-amber-500 px-1.5 py-0.5 rounded font-black">EKSEKUTIF</span>
                      </>
                    ) : (
                      <>
                        <span className="font-bold text-gray-100 text-sm tracking-tight">{branding.departmentCode} <span className="text-amber-400">{branding.subTitle}</span></span>
                        <span className="text-[9px] text-amber-300 font-mono bg-amber-950/60 px-1.5 py-0.5 rounded border border-amber-800/60 font-bold">{branding.cadBadgeText}</span>
                      </>
                    )}
                  </div>
                  <div className="text-[9px] text-gray-400 font-mono hidden sm:block">
                    {isGovernment ? 'Kantor Kepresidenan & Dewan Pemerintahan Negara' : branding.agencyJurisdiction}
                  </div>
                </div>
              </div>

              <div className="hidden lg:flex h-6 w-[1px] bg-gray-800 mx-1"></div>

              <div className="hidden xl:flex gap-2 text-[10px] uppercase tracking-wider font-semibold text-gray-500 items-center font-mono">
                {isGovernment ? (
                  <>
                    <span>OTORITAS: <strong className="text-amber-400">EKSEKUTIF TERTINGGI NEGARA</strong></span>
                    <span className="text-gray-700">•</span>
                    <span>ROSTER: <strong className="text-amber-400">{govRosterCount} Pejabat</strong></span>
                  </>
                ) : (
                  <>
                    <span>FREQ: <strong className="text-green-400">{branding.radioFreq}</strong></span>
                    <span className="text-gray-700">•</span>
                    <span>ROSTER: <strong className="text-amber-400">{roster.length} Personel</strong></span>
                  </>
                )}
              </div>
            </div>

            {/* Header Right Actions: Duty Toggle Button & Officer Badge */}
            <div className="flex items-center gap-2 text-xs">
              {/* PING STATUS & HEALTH MONITOR BUTTON (CHANNEL 1550418868814610433) - KHUSUS ATASAN */}
              {(isHighRank || isSupervisor || isAtasanRank(currentOfficer.rank)) && (
                <button
                  id="btn-system-ping-monitor"
                  type="button"
                  onClick={() => setIsPingModalOpen(true)}
                  className="px-2.5 py-1.5 bg-[#0D1522] hover:bg-[#142338] text-blue-300 hover:text-blue-200 border border-blue-500/60 hover:border-blue-400 rounded-lg text-xs font-bold font-mono transition flex items-center gap-1.5 shadow-sm shadow-blue-950/40"
                  title="Buka Panel Laporan Ping Status Real-Time Website & Bot Discord (Khusus Atasan / Komando)"
                >
                  <Activity className="w-3.5 h-3.5 text-emerald-400 animate-pulse" />
                  <span className="hidden sm:inline">📡 PING STATUS</span>
                  <span className="sm:hidden">PING</span>
                  <span className="w-1.5 h-1.5 rounded-full bg-emerald-400"></span>
                </button>
              )}

              {/* DEV MONITOR TELEMETRY BUTTON (KHUSUS DEVELOPER) */}
              {currentOfficer?.isDeveloper && (
                <button
                  id="btn-header-dev-monitor"
                  type="button"
                  onClick={() => setActiveNav('dev_monitor')}
                  className={`px-2.5 py-1.5 rounded-lg text-xs font-bold font-mono transition flex items-center gap-1.5 shadow-sm ${
                    activeNav === 'dev_monitor'
                      ? 'bg-emerald-600 text-white border border-emerald-400 shadow-emerald-950/60'
                      : 'bg-[#081714] hover:bg-[#0e2722] text-emerald-300 hover:text-emerald-200 border border-emerald-500/70 shadow-emerald-950/40'
                  }`}
                  title="Buka Konsol Utama Pengembang Sistem & Audit Log"
                >
                  <Terminal className="w-3.5 h-3.5 text-emerald-400 animate-pulse" />
                  <span className="hidden sm:inline">💻 KONSOL DEV</span>
                  <span className="sm:hidden">DEV</span>
                </button>
              )}

              {/* SWITCH TO ANDROID VIEW MODE BUTTON */}
              <button
                id="btn-switch-to-android-mode"
                type="button"
                onClick={handleToggleViewMode}
                className="px-2.5 py-1.5 bg-gradient-to-r from-emerald-950/80 to-teal-950/80 hover:from-emerald-900 hover:to-teal-900 text-emerald-300 border border-emerald-500/70 hover:border-emerald-400 rounded-lg text-xs font-bold font-mono transition flex items-center gap-1.5 shadow-sm shadow-emerald-950/40"
                title="Beralih ke Tampilan Khusus Android / Mobile Tactical MDT"
              >
                <Smartphone className="w-3.5 h-3.5 text-emerald-400" />
                <span className="hidden md:inline">📱 MODE ANDROID</span>
                <span className="md:hidden">ANDROID</span>
              </button>

              {/* GTA SA-MP & MOONLOADER OPERATIONAL GATEWAY BUTTON */}
              {!isGovernment && (
                <button
                  id="btn-samp-moonloader-hub"
                  type="button"
                  onClick={() => setIsSampModalOpen(true)}
                  className="px-2.5 py-1.5 bg-gradient-to-r from-cyan-950/80 to-[#0c1a2e] hover:from-cyan-900 hover:to-blue-900 text-cyan-300 border border-cyan-500/70 hover:border-cyan-400 rounded-lg text-xs font-bold font-mono transition flex items-center gap-1.5 shadow-sm shadow-cyan-950/40"
                  title="Hubungkan Status On/Off Duty Otomatis dengan Game GTA SA-MP via MoonLoader"
                >
                  <Gamepad2 className="w-3.5 h-3.5 text-cyan-400 animate-pulse" />
                  <span className="hidden md:inline">🎮 GTA SA-MP</span>
                  <span className="md:hidden">SA-MP</span>
                </button>
              )}


              {/* REALTIME FIREBASE CLOUD DATABASE STATUS BADGE */}
              <div 
                className={`hidden lg:flex items-center gap-1.5 px-2.5 py-1 bg-[#0A0D12] border rounded-lg text-[10px] font-mono shadow-sm ${
                  firebaseSync.quotaExhausted
                    ? 'border-amber-500/50 text-amber-300'
                    : firebaseSync.connected
                      ? 'border-cyan-500/40 text-cyan-300'
                      : 'border-gray-700 text-gray-400'
                }`}
                title={
                  firebaseSync.quotaExhausted
                    ? 'Mode Offline Aman: Kuota Firestore harian tercapai. Data tersimpan penuh secara lokal (LocalStorage).'
                    : firebaseSync.connected
                      ? 'Database Firestore Cloud Terkoneksi Real-time: Setiap input data baru otomatis tersinkronisasi'
                      : 'Mode Offline: Menggunakan penyimpanan lokal'
                }
              >
                <Cloud className={`w-3.5 h-3.5 ${
                  firebaseSync.quotaExhausted ? 'text-amber-400' : firebaseSync.connected ? 'text-cyan-400' : 'text-gray-500'
                }`} />
                <span className="font-bold">{firebaseSync.quotaExhausted ? 'PENYIMPANAN LOKAL' : 'DATABASE CLOUD'}</span>
                <span className={`w-1.5 h-1.5 rounded-full ${firebaseSync.quotaExhausted ? 'bg-amber-400' : 'bg-emerald-400 animate-ping'}`} />
                <span className={`text-[9px] font-bold ${firebaseSync.quotaExhausted ? 'text-amber-400' : 'text-emerald-400'}`}>
                  {firebaseSync.quotaExhausted ? 'LOCAL AKTIF' : 'AUTO-SYNC'}
                </span>
              </div>

              {/* ON/OFF DUTY DISPATCH TOGGLE BUTTON (Police only; Executive badge for government) */}
              {isGovernment ? (
                <div 
                  className="px-3 py-1.5 rounded-lg border border-amber-500/50 bg-amber-950/40 text-amber-300 font-mono text-xs font-bold flex items-center gap-1.5 shadow-sm shrink-0"
                >
                  <Crown className="w-3.5 h-3.5 text-amber-400" />
                  <span>KANTOR PEMERINTAHAN</span>
                </div>
              ) : (
                <button
                  id="duty-dispatch-toggle-btn"
                  onClick={() => setIsDutyModalOpen(true)}
                  className={`px-3 py-1.5 rounded-lg border font-mono text-xs font-bold transition flex items-center gap-1.5 shadow-sm shrink-0 ${
                    isDuty
                      ? 'bg-emerald-950/80 border-emerald-500 text-emerald-300 hover:bg-emerald-900/80 ring-1 ring-emerald-500/50'
                      : 'bg-rose-950/80 border-rose-500 text-rose-300 hover:bg-rose-900/80 ring-1 ring-rose-500/50'
                  }`}
                  title="Klik untuk ubah status tugas & kirim report duty ke Discord Webhook"
                >
                  <Power className="w-3.5 h-3.5" />
                  <span>{isDuty ? '🟢 8-1-1 ON DUTY' : '🔴 8-1-0 OFF DUTY'}</span>
                  {isDuty && (
                    <span className="text-[9px] bg-black/50 px-1.5 py-0.2 rounded border border-emerald-700/60 hidden sm:inline text-emerald-200">
                      {dutyDurationStr}
                    </span>
                  )}
                </button>
              )}

              {/* Active Officer / Government Official Identity Badge */}
              <div className={`flex items-center gap-2 px-2.5 py-1.5 rounded-lg border font-mono transition shrink-0 ${
                isGovernment
                  ? 'bg-amber-950/50 border-amber-500/80 text-amber-200 shadow-sm'
                  : isHighRank
                    ? 'bg-amber-950/40 border-amber-700/70 text-amber-300 shadow-sm'
                    : 'bg-[#0D1117] border-gray-800 text-gray-200'
              }`}>
                <div className={`w-6 h-6 rounded-full flex items-center justify-center font-bold shrink-0 ${
                  isGovernment
                    ? 'bg-amber-500 text-black font-black'
                    : isHighRank 
                      ? 'bg-amber-900/80 border border-amber-500/80 text-amber-300' 
                      : 'bg-blue-900/60 border border-blue-700/60 text-blue-300'
                }`}>
                  {isGovernment ? <Crown className="w-3.5 h-3.5" /> : <User className="w-3.5 h-3.5" />}
                </div>
                <div className="text-left leading-tight">
                  <div className="flex items-center gap-1.5">
                    <span className="font-bold text-gray-100 text-[11px] truncate max-w-[130px] lg:max-w-[180px]">
                      {currentOfficer.name}
                    </span>
                    <span className="text-[9px] bg-black/50 px-1.5 py-0.2 rounded border border-gray-700 text-gray-300">
                      {currentOfficer.badge}
                    </span>
                  </div>
                  <div className="flex items-center gap-1 text-[9px]">
                    <span className="text-amber-400 font-bold flex items-center gap-0.5">
                      {isGovernment ? '🏛️ ' : '★ '}{currentOfficer.rank}
                    </span>
                  </div>
                </div>
              </div>

              {/* Logout / Switch Account Button */}
              <button
                id="btn-logout-officer"
                type="button"
                onClick={handleLogout}
                className="px-3 py-1.5 bg-rose-950/70 hover:bg-rose-900 text-rose-200 hover:text-white border border-rose-700 hover:border-rose-500 rounded-lg text-xs font-bold font-mono transition flex items-center gap-1.5 shadow-sm shrink-0 active:scale-95"
                title="Keluar / Ganti Akun Petugas"
              >
                <LogOut className="w-3.5 h-3.5 text-rose-400" />
                <span>GANTI AKUN</span>
              </button>
            </div>
          </header>

          {/* High Density Sub-Navigation Strip */}
          <div className="bg-[#11141A] border-b border-gray-800 px-2 sm:px-4 py-1.5 flex items-center justify-between gap-1.5 relative">
            <button
              type="button"
              onClick={() => subNavRef.current?.scrollBy({ left: -220, behavior: 'smooth' })}
              className="p-1 rounded bg-gray-800/80 hover:bg-gray-700 text-gray-300 hover:text-white transition shrink-0 cursor-pointer"
              title="Geser menu navigasi ke kiri"
              aria-label="Geser ke kiri"
            >
              <ChevronLeft className="w-3.5 h-3.5" />
            </button>

            <div
              ref={subNavRef}
              onWheel={(e) => {
                if (e.deltaY !== 0 && !e.shiftKey && subNavRef.current) {
                  subNavRef.current.scrollLeft += e.deltaY;
                }
              }}
              className="flex-1 overflow-x-auto no-scrollbar scroll-smooth flex items-center gap-1"
            >
              <nav className="flex items-center gap-1 text-[11px] font-medium shrink-0">
                {(isGovernment ? [
                  { id: 'gov_suite', label: '🏛️ Layanan & Operasional Negara', icon: Crown, code: 'EXEC', moduleKey: undefined },
                  { id: 'citizen_portal', label: '🏛️ Layanan Warga (Pemerintahan)', icon: Globe, code: 'WARGA', moduleKey: undefined },
                  ...((isAtasan || currentOfficer?.isDeveloper || isDevBypass) ? [
                    { id: 'bonus', label: '💰 Perhitungan Bonus APBN', icon: Landmark, code: 'BONUS', moduleKey: undefined },
                  ] : []),
                  { id: 'documents', label: '📄 Surat & Dokumen Kenegaraan', icon: StampIcon, code: 'DOC', moduleKey: undefined },
                  { id: 'dmv', label: '👤 Sipil & DMV Kependudukan', icon: UserCheck, code: 'DMV', moduleKey: undefined },
                  { id: 'history', label: `📁 Catatan Kasus & Kriminal (${records.length})`, icon: FileText, code: 'LOG', moduleKey: undefined },
                  { id: 'gov_roster', label: `👥 Roster Pejabat (${govRosterCount})`, icon: Building2, code: 'GOV', moduleKey: undefined },
                  { id: 'gov_settings', label: '⚙️ Setting & Otoritas', icon: Settings, code: 'CFG', moduleKey: undefined },
                ] : [
                  { id: 'calc', label: 'Kalkulator Pasal', icon: Calculator, code: 'CALC', moduleKey: undefined },
                  ...((isAtasan || currentOfficer?.isDeveloper || isDevBypass) ? [
                    { id: 'bonus', label: '💰 Bonus Operasional (6 Kategori)', icon: Landmark, code: 'BONUS', moduleKey: undefined },
                  ] : []),
                  { id: 'citizen_portal', label: '🛡️ Layanan Warga (Kepolisian)', icon: Globe, code: 'WARGA', moduleKey: undefined },
                  { id: 'dmv', label: '👤 Sipil & DMV', icon: UserCheck, code: 'DMV', moduleKey: 'DMV_CITIZEN' as ModuleAccessKey },
                  { id: 'divisions', label: '🗂️ Case Files & Divisi', icon: Award, code: 'CASE', moduleKey: 'SPECIAL_DIVISIONS' as ModuleAccessKey },
                  { id: 'forensics', label: '🔬 Lab Forensik', icon: Microscope, code: 'LAB', moduleKey: 'FORENSICS' as ModuleAccessKey },
                  { id: 'documents', label: '📄 Surat & Dokumen', icon: StampIcon, code: 'DOC', moduleKey: 'OFFICIAL_DOCS' as ModuleAccessKey },
                  { id: 'detective', label: `🔍 Kasus Detektif (${detectiveCases.length})`, icon: Search, code: 'DB', moduleKey: 'DETECTIVE' as ModuleAccessKey },
                  { id: 'traffic', label: `🚗 BOLO & Sitaan (${boloList.length})`, icon: Car, code: 'BOLO', moduleKey: 'BOLO' as ModuleAccessKey },
                  { id: 'vault', label: '🏦 Brankas & Audit', icon: Landmark, code: 'VAULT', moduleKey: 'VAULT' as ModuleAccessKey },
                  { id: 'destruction', label: '💥 Peleburan Sitaan', icon: Flame, code: 'LEBUR', moduleKey: 'DESTRUCTION' as ModuleAccessKey },
                  { id: 'megaphone', label: 'Megaphone Studio', icon: Megaphone, code: '/M', moduleKey: undefined },
                  { id: 'rp', label: 'Hak Miranda & RP', icon: BookOpen, code: 'RP', moduleKey: undefined },
                  { id: 'sop', label: 'SOP & Ten-Codes', icon: Radio, code: 'SOP', moduleKey: undefined },
                  { 
                    id: 'history', 
                    label: `📁 Riwayat Kasus (${records.length})`, 
                    icon: FileText, 
                    code: 'LOG', 
                    moduleKey: 'CASE_HISTORY' as ModuleAccessKey,
                    isHighRankOnly: true
                  },
                  ...(isHighRank ? [
                    {
                      id: 'roster',
                      label: `👑 Roster Anggota (${roster.length})`,
                      icon: Users,
                      code: 'ROSTER',
                      moduleKey: undefined,
                      isHighRankOnly: true
                    },
                    {
                      id: 'settings',
                      label: 'Setting & Otoritas',
                      icon: Settings,
                      code: 'CFG',
                      moduleKey: undefined,
                      isHighRankOnly: true
                    }
                  ] : []),
                  ...((currentOfficer?.isDeveloper || isDevBypass) ? [
                    {
                      id: 'dev_monitor',
                      label: '🛠️ Mode Pengembang',
                      icon: Terminal,
                      code: 'DEV',
                      moduleKey: undefined
                    }
                  ] : []),
                ]).map((tab, tabIdx) => {
                  const Icon = tab.icon;
                  const isActive = activeNav === tab.id;
                  
                  // Calculate real-time clearance status
                  let isLocked = false;
                  let hasOtpActive = false;
                  if (tab.moduleKey) {
                    const clearance = checkDirectRankClearance(tab.moduleKey, currentOfficer);
                    hasOtpActive = Boolean(hasActiveUnlockedSession(tab.moduleKey, currentOfficer?.badge));
                    isLocked = !clearance.hasClearance && !hasOtpActive;
                  }

                  return (
                    <button
                      key={`${tab.id}-${tabIdx}`}
                      id={`nav-btn-${tab.id}`}
                      onClick={() => setActiveNav(tab.id as any)}
                      className={`px-2.5 py-1.5 rounded flex items-center gap-1.5 transition whitespace-nowrap text-xs ${
                        isActive
                          ? (isGovernment ? 'bg-amber-600 text-white font-bold shadow-sm shadow-amber-600/30 ring-1 ring-amber-400/50' : 'bg-blue-600 text-white font-bold shadow-sm shadow-blue-600/30 ring-1 ring-blue-400/40')
                          : isLocked
                            ? 'text-gray-400 hover:text-amber-300 hover:bg-amber-950/20 border border-transparent hover:border-amber-700/40'
                            : hasOtpActive
                              ? 'text-emerald-300 hover:text-emerald-200 hover:bg-emerald-950/30'
                              : 'text-gray-300 hover:text-gray-100 hover:bg-gray-800/60'
                      }`}
                      title={isLocked ? 'Memerlukan Otorisasi Pangkat / Divisi atau Kode OTP Atasan' : undefined}
                    >
                      <Icon className={`w-3.5 h-3.5 ${isLocked ? 'text-gray-500' : hasOtpActive ? 'text-emerald-400' : ''}`} />
                      <span>{tab.label}</span>
                      {isLocked && (
                        <span className="text-[9px] bg-gray-800/90 text-amber-400 px-1 py-0.2 rounded border border-amber-800/50 flex items-center gap-0.5">
                          <Lock className="w-2.5 h-2.5 inline" />
                        </span>
                      )}
                      {hasOtpActive && !isLocked && (
                        <span className="text-[9px] bg-emerald-950 text-emerald-300 px-1 py-0.2 rounded border border-emerald-700/60 font-mono">
                          OTP
                        </span>
                      )}
                    </button>
                  );
                })}
              </nav>
            </div>

            <button
              type="button"
              onClick={() => subNavRef.current?.scrollBy({ left: 220, behavior: 'smooth' })}
              className="p-1 rounded bg-gray-800/80 hover:bg-gray-700 text-gray-300 hover:text-white transition shrink-0 cursor-pointer"
              title="Geser menu navigasi ke kanan"
              aria-label="Geser ke kanan"
            >
              <ChevronRight className="w-3.5 h-3.5" />
            </button>

            <div className="hidden lg:flex items-center gap-2 text-[10px] font-mono text-gray-500 pl-2 shrink-0 border-l border-gray-800">
              {isGovernment ? (
                <span>WILAYAH: <strong className="text-amber-400">STATE OF HIGHSTATE</strong></span>
              ) : (
                <>
                  <span>STATUS: <strong className={isDuty ? 'text-emerald-400' : 'text-rose-400'}>{isDuty ? '10-8 ON DUTY' : '10-7 OFF DUTY'}</strong></span>
                </>
              )}
            </div>
          </div>
        </>
      )}

      {/* Main Content Body */}
      <main className={`max-w-7xl mx-auto px-2.5 sm:px-5 py-3 sm:py-4 flex-1 w-full ${isAndroidMode ? 'pb-24 sm:pb-28' : ''}`}>
        {/* Dynamic Division & Rank Badge Hero Banner */}
        <DivisionBadgeHero
          currentOfficer={currentOfficer}
          totalCases={detectiveCases.length}
          totalRecords={records.length}
          totalRoster={roster.length}
          totalGovRoster={govRosterCount}
          activeBoloCount={boloList.filter(b => b.active).length}
        />

        {activeNav === 'calc' && (
          <PasalCalculator 
            onSaveRecord={handleSaveRecord} 
            currentOfficer={currentOfficer}
          />
        )}
        {activeNav === 'bonus' && (
          <OfficerBonusHub
            currentOfficer={currentOfficer}
            roster={roster}
          />
        )}
        {activeNav === 'dmv' && (
          isGovernment ? (
            <CitizenDmvDatabase
              currentOfficer={currentOfficer}
            />
          ) : (
            <ModuleClearanceGuard
              moduleKey="DMV_CITIZEN"
              currentOfficer={currentOfficer}
              roster={roster}
            >
              <CitizenDmvDatabase
                currentOfficer={currentOfficer}
              />
            </ModuleClearanceGuard>
          )
        )}
        {activeNav === 'divisions' && (
          <ModuleClearanceGuard
            moduleKey="SPECIAL_DIVISIONS"
            currentOfficer={currentOfficer}
            roster={roster}
          >
            <SpecializedDivisionsHub
              currentOfficer={currentOfficer}
              roster={roster}
            />
          </ModuleClearanceGuard>
        )}
        {activeNav === 'forensics' && (
          <ModuleClearanceGuard
            moduleKey="FORENSICS"
            currentOfficer={currentOfficer}
            roster={roster}
          >
            <ForensicsLabBoard
              currentOfficer={currentOfficer}
            />
          </ModuleClearanceGuard>
        )}
        {activeNav === 'documents' && (
          isGovernment ? (
            <OfficialDocumentStudio
              currentOfficer={currentOfficer}
              webhookConfig={getDiscordWebhookConfig()}
            />
          ) : (
            <ModuleClearanceGuard
              moduleKey="OFFICIAL_DOCS"
              currentOfficer={currentOfficer}
              roster={roster}
            >
              <OfficialDocumentStudio
                currentOfficer={currentOfficer}
                webhookConfig={getDiscordWebhookConfig()}
              />
            </ModuleClearanceGuard>
          )
        )}
        {activeNav === 'citizen_portal' && (
          <CitizenPublicServicePortal
            currentOfficer={currentOfficer}
            initialSector={isGovernment ? 'GOVERNMENT' : 'POLICE'}
          />
        )}
        {activeNav === 'gov_suite' && (
          <GovernmentExecutiveHub
            currentOfficer={currentOfficer}
            onNavigateToDocuments={(presetId, initialData) => {
              setActiveNav('documents');
              if (presetId || initialData) {
                setTimeout(() => {
                  window.dispatchEvent(new CustomEvent('load-official-document-draft', {
                    detail: { presetId, docData: initialData }
                  }));
                }, 100);
              }
            }}
            onNavigateToDmv={() => setActiveNav('dmv')}
            onNavigateToRoster={() => setActiveNav('gov_roster')}
            onNavigateToHistory={() => setActiveNav('history')}
            onNavigateToSettings={() => setActiveNav('gov_settings')}
          />
        )}
        {activeNav === 'gov_roster' && (
          <GovernmentRosterManagement
            currentOfficer={currentOfficer}
            onNavigateToDocuments={() => setActiveNav('documents')}
          />
        )}
        {activeNav === 'gov_settings' && (
          <GovernmentSettingsView
            currentOfficer={currentOfficer}
            onNavigateToDocuments={(presetId, initialData) => {
              setActiveNav('documents');
              if (presetId || initialData) {
                setTimeout(() => {
                  window.dispatchEvent(new CustomEvent('load-official-document-draft', {
                    detail: { presetId, docData: initialData }
                  }));
                }, 100);
              }
            }}
            onNavigateToHub={() => setActiveNav('gov_suite')}
          />
        )}
        {activeNav === 'detective' && (
          <ModuleClearanceGuard
            moduleKey="DETECTIVE"
            currentOfficer={currentOfficer}
            roster={roster}
          >
            <DetectiveCaseBoard
              cases={detectiveCases}
              currentOfficer={currentOfficer}
              onSaveCase={handleSaveDetectiveCase}
              onCreateCase={handleCreateDetectiveCase}
              onDeleteCase={handleDeleteDetectiveCase}
            />
          </ModuleClearanceGuard>
        )}
        {activeNav === 'traffic' && (
          <ModuleClearanceGuard
            moduleKey="BOLO"
            currentOfficer={currentOfficer}
            roster={roster}
          >
            <BoloAndTrafficHub
              boloList={boloList}
              impoundList={impoundList}
              citationList={trafficCitations}
              currentOfficer={currentOfficer}
              onSaveBolo={handleSaveBoloAlerts}
              onSaveImpound={handleSaveImpoundRecords}
              onSaveCitation={handleSaveTrafficCitations}
              onOpenWebhookSettings={() => setIsWebhookModalOpen(true)}
            />
          </ModuleClearanceGuard>
        )}
        {activeNav === 'vault' && (
          <ModuleClearanceGuard
            moduleKey="VAULT"
            currentOfficer={currentOfficer}
            roster={roster}
          >
            <VaultAuditBoard
              currentOfficer={currentOfficer}
            />
          </ModuleClearanceGuard>
        )}
        {activeNav === 'destruction' && (
          <ModuleClearanceGuard
            moduleKey="DESTRUCTION"
            currentOfficer={currentOfficer}
            roster={roster}
          >
            <DestructionRegistryBoard
              currentOfficer={currentOfficer}
            />
          </ModuleClearanceGuard>
        )}
        {activeNav === 'megaphone' && <MegaphoneStudio />}
        {activeNav === 'rp' && <RoleplayActions />}
        {(activeNav === 'sop' || activeNav === 'dispatch') && <SopLibrary />}
        {activeNav === 'history' && (
          isGovernment ? (
            <ArrestHistory
              records={records}
              onDeleteRecord={handleDeleteRecord}
              onClearAll={handleClearAllRecords}
              onImportRecords={handleImportRecords}
              currentOfficer={currentOfficer}
              onSwitchOfficer={handleLogout}
            />
          ) : (
            <ModuleClearanceGuard
              moduleKey="CASE_HISTORY"
              currentOfficer={currentOfficer}
              roster={roster}
            >
              <ArrestHistory
                records={records}
                onDeleteRecord={handleDeleteRecord}
                onClearAll={handleClearAllRecords}
                onImportRecords={handleImportRecords}
                currentOfficer={currentOfficer}
                onSwitchOfficer={handleLogout}
              />
            </ModuleClearanceGuard>
          )
        )}
        {activeNav === 'roster' && (
          isHighRank ? (
            <RosterManagement
              roster={roster}
              currentOfficerRank={currentOfficer.rank as any}
              currentOfficerName={currentOfficer.name}
              currentOfficerBadge={currentOfficer.badge}
              onUpdateOfficer={handleUpdateOfficer}
              onRegisterOfficer={handleRegisterOfficer}
              onDeleteOfficer={handleDeleteOfficer}
              onPurgeNonAtasanOfficers={handlePurgeNonAtasanOfficers}
              onOpenPinResetAudit={() => setIsPinResetAuditModalOpen(true)}
              onOpenWebhookModal={(tab) => {
                setWebhookModalInitialTab((tab as any) || 'roster');
                setIsWebhookModalOpen(true);
              }}
              onNavigateToSettings={(sectionId) => {
                setActiveNav('settings');
                if (sectionId) {
                  setTimeout(() => {
                    const el = document.getElementById(sectionId);
                    if (el) el.scrollIntoView({ behavior: 'smooth' });
                  }, 150);
                }
              }}
              pendingPinResetCount={pendingPinCount}
            />
          ) : (
            <div className="bg-[#0f172a] border border-amber-500/30 rounded-2xl p-8 text-center max-w-xl mx-auto mt-12 shadow-2xl">
              <div className="w-16 h-16 bg-amber-500/10 border border-amber-500/30 rounded-2xl flex items-center justify-center mx-auto mb-4">
                <Users className="w-8 h-8 text-amber-400" />
              </div>
              <h2 className="text-xl font-bold text-white mb-2">Akses Terbatas: Roster Kepolisian</h2>
              <p className="text-gray-400 text-sm mb-6 leading-relaxed">
                Halaman pengelolaan dan manajemen seluruh anggota kepolisian hanya dapat diakses oleh jajaran <strong>High Command</strong> (Captain ke atas).
              </p>
              <button
                type="button"
                onClick={() => setActiveNav('calc')}
                className="px-6 py-2.5 bg-blue-600 hover:bg-blue-500 text-white text-sm font-semibold rounded-xl transition-all shadow-lg shadow-blue-900/30"
              >
                Kembali ke Kalkulator Kasus
              </button>
            </div>
          )
        )}
        {activeNav === 'settings' && (
          <SettingsView
            currentOfficer={currentOfficer}
            roster={roster}
            branding={branding}
            authorityPinConfig={authorityPinConfig}
            pinTimeRemaining={pinTimeRemaining as any}
            pendingPinCount={pendingPinCount}
            onOpenBrandingModal={() => setIsBrandingModalOpen(true)}
            onOpenOtpModal={() => {
              setOtpModalDefaultModule('VAULT');
              setIsOtpGeneratorModalOpen(true);
            }}
            onOpenAuthorityPinModal={() => setIsAuthorityPinModalOpen(true)}
            onOpenWebhookModal={() => {
              setWebhookModalInitialTab('case');
              setIsWebhookModalOpen(true);
            }}
            onOpenPinAuditModal={() => setIsPinResetAuditModalOpen(true)}
            onOpenExportAttendanceModal={() => setIsExportAttendanceModalOpen(true)}
            onOpenRecruitmentPortalModal={() => setIsRecruitmentPortalModalOpen(true)}
            onToggleViewMode={handleToggleViewMode}
            isAndroidMode={isAndroidMode}
            onNavigateToTab={(tab) => setActiveNav(tab as any)}
          />
        )}
      </main>
    </>
  )}

      {/* Duty Dispatch Modal */}
      <DutyControlModal
        isOpen={isDutyModalOpen}
        onClose={() => setIsDutyModalOpen(false)}
        currentOfficer={currentOfficer}
        isDuty={isDuty}
        dutyStartTime={dutyStartTime}
        onDutyStatusChanged={handleDutyStatusChanged}
      />

      {/* Discord Webhook Settings Modal (High Command Only) */}
      <WebhookSettingsModal
        isOpen={isWebhookModalOpen}
        onClose={() => setIsWebhookModalOpen(false)}
        currentOfficer={currentOfficer}
        onOpenBrandingModal={() => setIsBrandingModalOpen(true)}
        initialTab={webhookModalInitialTab}
      />

      {/* Authority PIN Modal (High Command & Hourly Auto-Rotation) */}
      <AuthorityPinModal
        isOpen={isAuthorityPinModalOpen}
        onClose={() => setIsAuthorityPinModalOpen(false)}
        currentOfficer={currentOfficer}
        onPinUpdated={(newConf) => {
          setAuthorityPinConfig(newConf);
          setPinTimeRemaining(formatRemainingTime(newConf.expiresAt));
        }}
      />

      {/* PIN Reset Request Audit & Authorization Modal (High Command Only) */}
      <PinResetAuditModal
        isOpen={isPinResetAuditModalOpen}
        onClose={() => {
          setIsPinResetAuditModalOpen(false);
          setPendingPinCount(getPendingPinResetCount());
        }}
        currentOfficer={currentOfficer}
        roster={roster}
        onUpdateOfficerPin={handleUpdateOfficerPin}
        onOpenWebhookSettings={() => setIsWebhookModalOpen(true)}
      />

      {/* Realtime Alert & Quick-Accept Banner for Online Supervisors */}
      <PinResetRealtimeNotifier
        currentOfficer={currentOfficer}
        roster={roster}
        onUpdateOfficerPin={handleUpdateOfficerPin}
        onOpenAuditModal={() => setIsPinResetAuditModalOpen(true)}
      />

      {/* OTP Clearance & Disposition Generator Modal (Supervisor & High Command) */}
      <OtpGeneratorModal
        isOpen={isOtpGeneratorModalOpen}
        onClose={() => setIsOtpGeneratorModalOpen(false)}
        currentOfficer={currentOfficer}
        roster={roster}
        defaultModule={otpModalDefaultModule}
      />

      {/* Custom Website Logo & Department Branding Modal (Khusus Atasan) */}
      <CustomBrandingModal
        isOpen={isBrandingModalOpen && Boolean(isAtasan && !isGovernment)}
        onClose={() => setIsBrandingModalOpen(false)}
        currentOfficer={currentOfficer}
        onBrandingUpdated={cfg => setBranding(cfg)}
      />

      {/* Recruitment & Academy Information Settings Modal (High Command / Supervisor) */}
      <RecruitmentPortalSettingsModal
        isOpen={isRecruitmentPortalModalOpen}
        onClose={() => setIsRecruitmentPortalModalOpen(false)}
        currentOfficer={currentOfficer}
      />

      {/* Export Absen Mingguan Modal (Excel / ZIP / CSV / Print) */}
      <ExportAttendanceModal
        isOpen={isExportAttendanceModalOpen}
        onClose={() => setIsExportAttendanceModalOpen(false)}
        roster={roster}
        departmentName={branding.departmentName}
      />

      {/* Discord Release Announcement & Server CMD Settings Modal */}
      <DiscordReleaseAnnouncementModal
        isOpen={isReleaseModalOpen}
        onClose={() => setIsReleaseModalOpen(false)}
        currentUser={currentOfficer ? {
          name: currentOfficer.name,
          badge: currentOfficer.badge,
          rank: currentOfficer.rank
        } : undefined}
      />

      {/* Realtime Website & Discord Bot System Ping Monitor Modal (Khusus Atasan) */}
      <SystemPingModal
        isOpen={isPingModalOpen && Boolean(isHighRank || isSupervisor || isAtasanRank(currentOfficer?.rank))}
        onClose={() => setIsPingModalOpen(false)}
        currentOfficer={currentOfficer}
      />

      {/* GTA SA-MP & MoonLoader Operational Gateway Modal */}
      <SampMoonLoaderModal
        isOpen={isSampModalOpen}
        onClose={() => setIsSampModalOpen(false)}
        currentOfficer={currentOfficer}
        onDutyStatusChanged={handleDutyStatusChanged}
      />


      {/* Saweria Interactive Donation Modal */}
      {isSaweriaModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/85 backdrop-blur-sm animate-fadeIn">
          <div className="bg-[#0B0F17] border-2 border-amber-500/80 rounded-2xl w-full max-w-md p-5 text-gray-200 font-sans shadow-2xl relative space-y-4">
            <button
              type="button"
              onClick={() => setIsSaweriaModalOpen(false)}
              className="absolute top-4 right-4 text-gray-400 hover:text-white p-1 rounded-lg hover:bg-white/10 transition cursor-pointer"
            >
              <X className="w-5 h-5" />
            </button>

            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-xl bg-amber-500/20 border border-amber-400 text-amber-300 flex items-center justify-center shadow-md">
                <Coffee className="w-5 h-5" />
              </div>
              <div>
                <h3 className="font-bold text-white text-sm">Dukung & Donasi Pengembang Website</h3>
                <p className="text-[11px] text-amber-300/80 font-mono">Saweria Resmi: saweria.co/LinuxStore</p>
              </div>
            </div>

            <p className="text-xs text-gray-300 leading-relaxed">
              Terima kasih telah menggunakan sistem MDT HSPD. Anda dapat memberikan apresiasi dan mendukung server serta pengembangan fitur secara langsung di platform Saweria:
            </p>

            <div className="bg-black/60 border border-amber-500/40 rounded-xl p-3 flex items-center justify-between gap-2 font-mono text-xs text-amber-200">
              <span className="truncate select-all font-bold">https://saweria.co/LinuxStore</span>
              <button
                type="button"
                onClick={() => {
                  try {
                    navigator.clipboard.writeText(SAWERIA_DONATION_URL);
                    setSaweriaCopied(true);
                    setTimeout(() => setSaweriaCopied(false), 2500);
                  } catch {}
                }}
                className={`px-3 py-1.5 rounded-lg text-[10px] font-bold transition flex items-center gap-1 cursor-pointer shrink-0 ${
                  saweriaCopied
                    ? 'bg-emerald-600 text-white'
                    : 'bg-amber-500 hover:bg-amber-400 text-black'
                }`}
              >
                {saweriaCopied ? (
                  <>
                    <Check className="w-3 h-3" />
                    <span>Tersalin!</span>
                  </>
                ) : (
                  <>
                    <Copy className="w-3 h-3" />
                    <span>Salin Link</span>
                  </>
                )}
              </button>
            </div>

            <div className="flex items-center gap-2 pt-2">
              <a
                href={SAWERIA_DONATION_URL}
                target="_blank"
                rel="noopener noreferrer"
                onClick={() => setIsSaweriaModalOpen(false)}
                className="flex-1 py-2 rounded-xl bg-gradient-to-r from-amber-500 to-yellow-400 hover:from-amber-400 hover:to-yellow-300 text-black font-black text-xs text-center flex items-center justify-center gap-1.5 shadow transition cursor-pointer"
              >
                <Coffee className="w-4 h-4" />
                <span>Buka Saweria Sekarang ↗</span>
              </a>
              <button
                type="button"
                onClick={() => setIsSaweriaModalOpen(false)}
                className="px-4 py-2 rounded-xl bg-white/10 hover:bg-white/20 text-gray-300 font-bold text-xs transition cursor-pointer"
              >
                Tutup
              </button>
            </div>
          </div>
        </div>
      )}

      {/* High Density Footer Status Line */}
      <footer className="border-t border-gray-800 bg-[#161B22] py-2 px-4 text-[11px] text-gray-500">
        <div className="max-w-7xl mx-auto flex flex-col sm:flex-row items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <span className="font-bold text-gray-400">HIGHSTATE ROLEPLAY POLICE DEPT</span>
            <span className="text-gray-700">•</span>
            <span className="font-mono text-[10px]">MDC-CAD-AUTHORIZED</span>
          </div>
          <div className="flex items-center gap-3 font-mono text-[10px]">
            <span>STATUS: <strong className={isDuty ? 'text-emerald-400' : 'text-rose-400'}>{isDuty ? '🟢 10-8 ON DUTY' : '🔴 10-7 OFF DUTY'}</strong></span>
            <span className="text-gray-700">|</span>
            <span>PETUGAS: <strong className="text-gray-300">{currentOfficer.name} ({currentOfficer.badge})</strong></span>
            <span className="text-gray-700">|</span>
            <span>RANK: <strong className={isHighRank ? 'text-amber-400' : 'text-gray-300'}>{currentOfficer.rank}</strong></span>
          </div>
        </div>
      </footer>
      <SpeedInsights />
    </div>
  );
}
