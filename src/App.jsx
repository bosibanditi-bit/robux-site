import React, { useState, useEffect, useMemo, useRef } from 'react';
import {
  Search,
  Bell,
  Settings,
  Home,
  User,
  MessageSquare,
  Users,
  Shirt,
  Backpack,
  ArrowLeftRight,
  Building2,
  Newspaper,
  Store,
  Gift,
  ChevronDown,
  ChevronRight,
  ChevronLeft,
  X,
  CheckCircle2,
  Loader2,
  UserPlus,
  Upload,
  Tag,
  Gamepad2,
  Paintbrush,
  PiggyBank,
  Menu,
  History,
  Trash2,
  BadgeCheck,
  Image as ImageIcon,
  RotateCcw,
  Star,
} from 'lucide-react';

// ============================================================================
// 1. INITIAL DATA & STORAGE KEYS
// ============================================================================

const STORAGE_KEYS = {
  BALANCE: 'rblx_dark_balance_goata_v7',
  FRIENDS: 'rblx_dark_friends_goata_v7',
  HISTORY: 'rblx_dark_history_goata_v7',
  PROFILE: 'rblx_dark_profile_goata_v7',
  ASSETS: 'rblx_dark_assets_goata_v7',
};

const DEFAULT_PROFILE = {
  displayName: 'Goata',
  username: 'danielparent004',
  avatarUrl: '',
};

const DEFAULT_ASSETS = {
  logoUrl: 'https://upload.wikimedia.org/wikipedia/commons/7/7e/Roblox_Logo_2022.svg',
  logoInvert: true,
  robuxIconUrl: '',
  plusIconUrl: '',
};

const ALL_PACKAGES = [
  { robux: 24000, oldRobux: 22500, bonus: '+ 1,500 more', price: '$199.99' },
  { robux: 11000, oldRobux: 10000, bonus: '+ 1,000 more', price: '$99.99' },
  { robux: 5250, oldRobux: 4500, bonus: '+ 750 more', price: '$49.99' },
  { robux: 3625, oldRobux: 3150, bonus: '+ 475 more', price: '$34.99' },
  { robux: 2000, oldRobux: 1700, bonus: '+ 300 more', price: '$19.99' },
  { robux: 1500, oldRobux: 1200, bonus: '+ 300 more', price: '$14.99' },
  { robux: 1000, oldRobux: 800, bonus: '+ 200 more', price: '$9.99', forYou: true },
  { robux: 500, oldRobux: 400, bonus: '+ 100 more', price: '$4.99' },
];

const FAQ_ITEMS = [
  {
    q: 'What are Robux?',
    a: 'Robux is the virtual currency on Roblox that lets you buy upgrades for your avatar, special abilities in experiences, and access to exclusive items.',
  },
  {
    q: 'Where are my Robux?',
    a: 'Your Robux balance appears in the top-right corner of the navigation bar and at the top of the Robux page. Most purchases arrive immediately.',
  },
  {
    q: 'Do Robux expire?',
    a: 'No, Robux added to your Roblox account never expire as long as your account remains active.',
  },
  {
    q: 'How to redeem your gift card?',
    a: 'Go to roblox.com/redeem, sign in to your account, enter the PIN from your gift card, and click Redeem to convert your credit into Robux.',
  },
];

// ============================================================================
// 2. UTILITIES & API CALLS (/api/roblox)
// ============================================================================

function formatNum(n) {
  return new Intl.NumberFormat('en-US').format(n);
}

function loadLS(key, fallback) {
  try {
    const raw = window.localStorage.getItem(key);
    return raw ? JSON.parse(raw) : fallback;
  } catch {
    return fallback;
  }
}

function saveLS(key, value) {
  try {
    window.localStorage.setItem(key, JSON.stringify(value));
  } catch {
    // ignore storage quota errors
  }
}

async function fetchProfileAndFriends(username, signal) {
  try {
    const res = await fetch(
      `/api/roblox?action=friends&username=${encodeURIComponent(username)}`,
      { signal }
    );
    if (!res.ok) return null;
    const json = await res.json();
    return {
      profile: json?.profile || null,
      totalFriends: json?.totalFriends || 0,
      friends: (json?.friends || []).map((f) => ({
        ...f,
        hasPlus: (f.robloxId || 0) % 3 === 0,
      })),
    };
  } catch {
    return null;
  }
}

async function lookupExactRobloxUsers(usernames, signal) {
  const cleanNames = usernames
    .map((u) => u.trim().replace(/^@/, ''))
    .filter((u) => u.length >= 2 && !/\s/.test(u));
  if (cleanNames.length === 0) return [];

  try {
    const res = await fetch(
      `/api/roblox?action=users&names=${encodeURIComponent(cleanNames.join(','))}`,
      { signal }
    );
    if (!res.ok) return [];
    const json = await res.json();
    return (json?.users ?? []).map((u) => ({
      ...u,
      hasPlus: (u.robloxId || 0) % 3 === 0,
    }));
  } catch {
    return [];
  }
}

async function searchRobloxUsers(query, signal) {
  const clean = query.trim().replace(/^@/, '');
  if (clean.length < 2) return [];

  try {
    const res = await fetch(
      `/api/roblox?action=search&q=${encodeURIComponent(clean)}`,
      { signal }
    );
    if (!res.ok) return [];
    const json = await res.json();
    return (json?.users ?? []).map((u) => ({
      ...u,
      hasPlus: (u.robloxId || 0) % 3 === 0,
    }));
  } catch {
    return [];
  }
}

// ============================================================================
// 3. EXACT ROBLOX WORDMARK, HEXAGON ICONS & AVATARS
// ============================================================================

const RobloxWordmark = ({ assets }) => {
  const [imgErr, setImgErr] = useState(false);

  useEffect(() => {
    setImgErr(false);
  }, [assets.logoUrl]);

  if (assets.logoUrl && !imgErr) {
    return (
      <img
        src={assets.logoUrl}
        alt="Roblox"
        onError={() => setImgErr(true)}
        className={`h-[22px] w-auto object-contain select-none ${
          assets.logoInvert ? 'brightness-0 invert' : ''
        }`}
      />
    );
  }

  return (
    <div className="flex items-center select-none font-black text-[22px] tracking-[-0.04em] text-white leading-none">
      <span>R</span>
      <svg
        viewBox="0 0 24 24"
        className="w-[19px] h-[19px] mx-[1px]"
        fill="none"
        aria-hidden="true"
      >
        <rect
          x="5.5"
          y="2.2"
          width="15.5"
          height="15.5"
          rx="0.8"
          transform="rotate(14 5.5 2.2)"
          fill="#FFFFFF"
        />
        <rect
          x="10.4"
          y="8"
          width="4.2"
          height="4.2"
          rx="0.2"
          transform="rotate(14 10.4 8)"
          fill="#191B1F"
        />
      </svg>
      <span>BLOX</span>
    </div>
  );
};

const RobuxIcon = ({ className = 'w-5 h-5', customUrl = '' }) => {
  const [imgErr, setImgErr] = useState(false);

  useEffect(() => {
    setImgErr(false);
  }, [customUrl]);

  if (customUrl && !imgErr) {
    return (
      <img
        src={customUrl}
        alt="Robux"
        onError={() => setImgErr(true)}
        className={`${className} object-contain shrink-0`}
      />
    );
  }

  return (
    <svg viewBox="0 0 24 24" fill="none" className={className} aria-hidden="true">
      {/* Outer rounded hexagon ring */}
      <path
        d="M10.75 2.1a2.5 2.5 0 0 1 2.5 0l6.6 3.81a2.5 2.5 0 0 1 1.25 2.17v7.84a2.5 2.5 0 0 1-1.25 2.17l-6.6 3.81a2.5 2.5 0 0 1-2.5 0l-6.6-3.81a2.5 2.5 0 0 1-1.25-2.17V8.08a2.5 2.5 0 0 1 1.25-2.17l6.6-3.81Z"
        stroke="currentColor"
        strokeWidth="2.1"
        strokeLinejoin="round"
      />
      {/* Solid inner hexagon with hollow square cutout */}
      <path
        fillRule="evenodd"
        clipRule="evenodd"
        d="M12 5.2L17.9 8.6V15.4L12 18.8L6.1 15.4V8.6L12 5.2ZM9.4 9.4V14.6H14.6V9.4H9.4Z"
        fill="currentColor"
      />
    </svg>
  );
};

/** Exact Hexagon 'P' Roblox Plus Icon matching your screenshots */
const PlusHexIcon = ({ className = 'w-5 h-5', customUrl = '' }) => {
  const [imgErr, setImgErr] = useState(false);

  useEffect(() => {
    setImgErr(false);
  }, [customUrl]);

  if (customUrl && !imgErr) {
    return (
      <img
        src={customUrl}
        alt="Roblox Plus"
        onError={() => setImgErr(true)}
        className={`${className} object-contain shrink-0`}
      />
    );
  }

  return (
    <svg viewBox="0 0 24 24" fill="none" className={className} aria-hidden="true">
      <path
        d="M10.75 2.4a2.5 2.5 0 0 1 2.5 0l6.2 3.58a2.5 2.5 0 0 1 1.25 2.17v7.7a2.5 2.5 0 0 1-1.25 2.17l-6.2 3.58a2.5 2.5 0 0 1-2.5 0l-6.2-3.58A2.5 2.5 0 0 1 3.3 15.85v-7.7a2.5 2.5 0 0 1 1.25-2.17l6.2-3.58Z"
        stroke="currentColor"
        strokeWidth="1.9"
        strokeLinejoin="round"
      />
      <path
        d="M9.4 16.4V7.7h3.4c1.75 0 2.9.98 2.9 2.65 0 1.7-1.15 2.68-2.9 2.68h-1.5v3.37H9.4Zm1.9-4.9h1.35c.78 0 1.22-.42 1.22-1.13 0-.7-.44-1.1-1.22-1.1H11.3v2.23Z"
        fill="currentColor"
      />
    </svg>
  );
};

const AvatarCircle = ({ avatarUrl, name, size = 'md' }) => {
  const [imgErr, setImgErr] = useState(false);

  useEffect(() => {
    setImgErr(false);
  }, [avatarUrl]);

  const sizeCls =
    size === 'sm'
      ? 'w-7 h-7'
      : size === 'lg'
      ? 'w-14 h-14'
      : 'w-10 h-10';

  if (avatarUrl && !imgErr) {
    return (
      <div
        className={`${sizeCls} rounded-full overflow-hidden shrink-0 border border-white/12 bg-[#23262F]`}
      >
        <img
          src={avatarUrl}
          alt={name}
          onError={() => setImgErr(true)}
          className="w-full h-full object-cover"
        />
      </div>
    );
  }

  const initial = (name || '?').slice(0, 1).toUpperCase();
  return (
    <div
      className={`${sizeCls} rounded-full overflow-hidden shrink-0 border border-white/12 bg-[#2A2D36] flex items-center justify-center text-[14px] font-bold text-[#D5D7DD]`}
    >
      {initial}
    </div>
  );
};

// ============================================================================
// 4. MAIN APPLICATION
// ============================================================================

export default function App() {
  const [profile, setProfile] = useState(() =>
    loadLS(STORAGE_KEYS.PROFILE, DEFAULT_PROFILE)
  );
  const [assets, setAssets] = useState(() =>
    loadLS(STORAGE_KEYS.ASSETS, DEFAULT_ASSETS)
  );
  const [balance, setBalance] = useState(() =>
    loadLS(STORAGE_KEYS.BALANCE, 9)
  );
  const [friends, setFriends] = useState(() =>
    loadLS(STORAGE_KEYS.FRIENDS, [])
  );
  const [totalFriendsCount, setTotalFriendsCount] = useState(41);
  const [isLoadingFriends, setIsLoadingFriends] = useState(false);
  const [history, setHistory] = useState(() =>
    loadLS(STORAGE_KEYS.HISTORY, [])
  );

  // FAQ open index
  const [openFaq, setOpenFaq] = useState(null);

  // Modals & UI states
  const [sendModalOpen, setSendModalOpen] = useState(false);
  const [settingsModalOpen, setSettingsModalOpen] = useState(false);
  const [historyModalOpen, setHistoryModalOpen] = useState(false);
  const [mobileSidebarOpen, setMobileSidebarOpen] = useState(false);
  const [toastMsg, setToastMsg] = useState(null);

  // Send Robux modal states
  const [friendSearch, setFriendSearch] = useState('');
  const [liveResults, setLiveResults] = useState([]);
  const [isSearchingRoblox, setIsSearchingRoblox] = useState(false);
  const [selectedFriend, setSelectedFriend] = useState(null);
  const [sendAmount, setSendAmount] = useState('');
  const [sendNote, setSendNote] = useState('');
  const [sendError, setSendError] = useState(null);
  const [isSending, setIsSending] = useState(false);
  const [lastSentBanner, setLastSentBanner] = useState(null);

  // Settings form states
  const [balanceInput, setBalanceInput] = useState(String(balance));
  const [profileUsernameInput, setProfileUsernameInput] = useState(profile.username);
  const [isLoadingProfile, setIsLoadingProfile] = useState(false);
  const [quickAddUsername, setQuickAddUsername] = useState('');

  const searchInputRef = useRef(null);

  // Persist to localStorage
  useEffect(() => saveLS(STORAGE_KEYS.BALANCE, balance), [balance]);
  useEffect(() => saveLS(STORAGE_KEYS.FRIENDS, friends), [friends]);
  useEffect(() => saveLS(STORAGE_KEYS.HISTORY, history), [history]);
  useEffect(() => saveLS(STORAGE_KEYS.PROFILE, profile), [profile]);
  useEffect(() => saveLS(STORAGE_KEYS.ASSETS, assets), [assets]);

  // Load Plus Jakarta Sans font
  useEffect(() => {
    const id = 'rblx-builder-font';
    if (!document.getElementById(id)) {
      const link = document.createElement('link');
      link.id = id;
      link.rel = 'stylesheet';
      link.href =
        'https://fonts.googleapis.com/css2?family=Plus+Jakarta+Sans:wght@400;500;600;700;800&display=swap';
      document.head.appendChild(link);
    }
  }, []);

  // Auto-load REAL profile + REAL friends (or real random newer players)
  useEffect(() => {
    const controller = new AbortController();
    setIsLoadingFriends(true);

    (async () => {
      const data = await fetchProfileAndFriends(profile.username, controller.signal);
      if (controller.signal.aborted) return;

      if (data?.profile) {
        setProfile((prev) => ({
          ...prev,
          displayName: data.profile.displayName || prev.displayName,
          username: data.profile.username || prev.username,
          avatarUrl: data.profile.avatarUrl || prev.avatarUrl,
        }));
      }

      if (data?.friends && data.friends.length > 0) {
        setTotalFriendsCount(data.totalFriends || data.friends.length);
        setFriends(data.friends);
      }
      setIsLoadingFriends(false);
    })();

    return () => controller.abort();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Live debounced Roblox username search inside the Send modal
  useEffect(() => {
    const q = friendSearch.trim().replace(/^@/, '');
    if (!sendModalOpen || selectedFriend || q.length < 2) {
      setLiveResults([]);
      setIsSearchingRoblox(false);
      return;
    }

    const controller = new AbortController();
    setIsSearchingRoblox(true);

    const timer = window.setTimeout(async () => {
      const results = await searchRobloxUsers(q, controller.signal);
      if (!controller.signal.aborted) {
        setLiveResults(results);
        setIsSearchingRoblox(false);
      }
    }, 280);

    return () => {
      window.clearTimeout(timer);
      controller.abort();
    };
  }, [friendSearch, sendModalOpen, selectedFriend]);

  const showToast = (msg) => {
    setToastMsg(msg);
    window.setTimeout(() => {
      setToastMsg((curr) => (curr === msg ? null : curr));
    }, 3200);
  };

  const filteredFriends = useMemo(() => {
    const q = friendSearch.trim().replace(/^@/, '').toLowerCase();
    if (!q) return friends;
    return friends.filter(
      (f) =>
        f.username.toLowerCase().includes(q) ||
        (f.displayName && f.displayName.toLowerCase().includes(q))
    );
  }, [friends, friendSearch]);

  const uniqueLiveResults = useMemo(() => {
    const friendSet = new Set(friends.map((f) => f.username.toLowerCase()));
    return liveResults.filter((u) => !friendSet.has(u.username.toLowerCase()));
  }, [liveResults, friends]);

  const selectUserForSend = (user) => {
    setFriends((prev) => {
      const idx = prev.findIndex(
        (f) => f.username.toLowerCase() === user.username.toLowerCase()
      );
      if (idx >= 0) {
        const copy = [...prev];
        copy[idx] = { ...copy[idx], ...user };
        return copy;
      }
      return [user, ...prev];
    });
    setSelectedFriend(user);
    setSendError(null);
  };

  const handleAddFriendToList = (user, e) => {
    if (e) e.stopPropagation();
    setFriends((prev) => {
      if (prev.some((f) => f.username.toLowerCase() === user.username.toLowerCase())) {
        return prev;
      }
      return [user, ...prev];
    });
    setTotalFriendsCount((c) => c + 1);
    showToast(`Added ${user.username} to My friends`);
  };

  const handleQuickAddByUsername = async () => {
    const clean = quickAddUsername.trim().replace(/^@/, '');
    if (clean.length < 2) return;
    const fetched = await lookupExactRobloxUsers([clean]);
    if (fetched[0]) {
      handleAddFriendToList(fetched[0]);
      setQuickAddUsername('');
    } else {
      showToast(`Roblox user "${clean}" not found`);
    }
  };

  const openSendModal = () => {
    setSelectedFriend(null);
    setFriendSearch('');
    setSendAmount('');
    setSendNote('');
    setSendError(null);
    setIsSending(false);
    setSendModalOpen(true);
  };

  const openSettingsModal = () => {
    setBalanceInput(String(balance));
    setProfileUsernameInput(profile.username);
    setSettingsModalOpen(true);
  };

  const handleSaveBalance = (e) => {
    e.preventDefault();
    const cleaned = parseInt(balanceInput.replace(/[^0-9]/g, ''), 10);
    if (!Number.isNaN(cleaned) && cleaned >= 0) {
      setBalance(cleaned);
      showToast(`Robux balance updated to ${formatNum(cleaned)}`);
    }
  };

  const handleSyncProfile = async (e) => {
    e.preventDefault();
    const clean = profileUsernameInput.trim().replace(/^@/, '');
    if (clean.length < 2) return;
    setIsLoadingProfile(true);
    const data = await fetchProfileAndFriends(clean);
    setIsLoadingProfile(false);
    if (data?.profile) {
      setProfile({
        displayName: data.profile.displayName || data.profile.username,
        username: data.profile.username,
        avatarUrl: data.profile.avatarUrl || '',
      });
      if (data.friends && data.friends.length > 0) {
        setFriends(data.friends);
        setTotalFriendsCount(data.totalFriends || data.friends.length);
      }
      showToast(`Synced ${data.profile.displayName}!`);
    } else {
      showToast(`Could not find Roblox user "${clean}"`);
    }
  };

  const handleAssetFileUpload = (field) => (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      const dataUrl = String(reader.result || '');
      setAssets((prev) => ({
        ...prev,
        [field]: dataUrl,
        ...(field === 'logoUrl' ? { logoInvert: false } : {}),
      }));
      showToast('Icon updated!');
    };
    reader.readAsDataURL(file);
  };

  const handleBuyPackage = (robux) => {
    setBalance((prev) => prev + robux);
    showToast(`+${formatNum(robux)} Robux added to your balance!`);
  };

  const handleConfirmSend = (e) => {
    e.preventDefault();
    if (!selectedFriend) return;
    setSendError(null);

    const amt = parseInt(sendAmount.replace(/[^0-9]/g, ''), 10);
    if (!amt || amt <= 0) {
      setSendError('Enter a valid Robux amount greater than 0.');
      return;
    }
    if (amt > balance) {
      setSendError(
        `Insufficient Robux. Click your balance (${formatNum(balance)}) to add more.`
      );
      return;
    }

    const recipientName = selectedFriend.username;
    setIsSending(true);

    window.setTimeout(() => {
      const tx = {
        id: `RBLX-${Math.floor(1000000 + Math.random() * 9000000)}`,
        recipient: recipientName,
        amount: amt,
        note: sendNote.trim(),
        timestamp: new Date().toLocaleTimeString([], {
          hour: 'numeric',
          minute: '2-digit',
        }),
      };

      setBalance((prev) => Math.max(0, prev - amt));
      setHistory((prev) => [tx, ...prev]);
      setIsSending(false);

      setSelectedFriend(null);
      setFriendSearch('');
      setSendAmount('');
      setSendNote('');
      setLastSentBanner({ amount: amt, username: recipientName });

      window.setTimeout(() => {
        searchInputRef.current?.focus();
      }, 40);
    }, 600);
  };

  const sidebarItems = [
    { label: 'Home', icon: Home },
    { label: 'Profile', icon: User },
    {
      label: 'Roblox Plus',
      icon: (props) => <PlusHexIcon {...props} customUrl={assets.plusIconUrl} />,
    },
    { label: 'Messages', icon: MessageSquare, badge: '1' },
    { label: 'Friends', icon: Users, onClick: openSendModal },
    { label: 'Avatar', icon: Shirt },
    { label: 'Inventory', icon: Backpack },
    { label: 'Trade', icon: ArrowLeftRight },
    { label: 'Communities', icon: Building2 },
    { label: 'Newsroom', icon: Newspaper },
    { label: 'Official Store', icon: Store },
    { label: 'Buy Gift Cards', icon: Gift },
  ];

  return (
    <div
      className="min-h-screen bg-[#121215] text-white flex flex-col selection:bg-[#335FFF] selection:text-white"
      style={{
        fontFamily: "'Plus Jakarta Sans', -apple-system, BlinkMacSystemFont, sans-serif",
      }}
    >
      {/* ====================================================================
          TOP NAVIGATION BAR (Matches Roblox Exact Height & Spacing)
         ==================================================================== */}
      <header className="sticky top-0 z-40 h-12 bg-[#191B1F] border-b border-[#272A32] px-4 flex items-center justify-between gap-4">
        <div className="flex items-center gap-6 lg:gap-8 min-w-0">
          <button
            type="button"
            onClick={() => setMobileSidebarOpen((p) => !p)}
            className="lg:hidden p-1.5 rounded-md text-[#B8BCC6] hover:bg-white/10 hover:text-white cursor-pointer"
            aria-label="Toggle Menu"
          >
            <Menu className="w-5 h-5" />
          </button>

          <button
            type="button"
            onClick={() => window.scrollTo({ top: 0, behavior: 'smooth' })}
            className="cursor-pointer shrink-0 flex items-center"
          >
            <RobloxWordmark assets={assets} />
          </button>

          <nav className="hidden md:flex items-center gap-7 text-[15px] font-bold text-[#E4E6EB]">
            <button type="button" className="hover:text-white transition-colors cursor-pointer">
              Charts
            </button>
            <button type="button" className="hover:text-white transition-colors cursor-pointer">
              Marketplace
            </button>
            <button type="button" className="hover:text-white transition-colors cursor-pointer">
              Create
            </button>
            <button type="button" className="text-white cursor-pointer">
              Robux
            </button>
          </nav>

          <div className="hidden sm:flex items-center relative w-52 md:w-64 lg:w-[270px]">
            <Search className="w-4 h-4 text-[#8E929E] absolute left-3 pointer-events-none" />
            <input
              type="text"
              placeholder="Search"
              onClick={openSendModal}
              readOnly
              className="w-full h-8 pl-9 pr-3 rounded-[8px] bg-[#121215] border border-[#343742] text-[14px] text-white placeholder:text-[#9A9EA9] focus:outline-none focus:border-[#5C6170] cursor-pointer"
            />
          </div>
        </div>

        <div className="flex items-center gap-3.5 sm:gap-4 shrink-0">
          <button
            type="button"
            onClick={openSettingsModal}
            className="hidden sm:flex items-center gap-2 hover:bg-white/5 px-2 py-1 rounded-lg transition-colors cursor-pointer"
            title={`Account: ${profile.displayName} (@${profile.username})`}
          >
            <AvatarCircle
              avatarUrl={profile.avatarUrl}
              name={profile.displayName}
              size="sm"
            />
            <span className="text-[13px] font-bold text-white max-w-[120px] truncate">
              {profile.displayName}
            </span>
          </button>

          <button
            type="button"
            onClick={() => setHistoryModalOpen(true)}
            className="relative p-1.5 rounded-lg text-[#E4E6EB] hover:text-white hover:bg-white/10 transition-colors cursor-pointer"
            title="Notifications"
          >
            <Bell className="w-5 h-5" />
            {history.length > 0 && (
              <span className="absolute top-1 right-1 w-2 h-2 rounded-full bg-[#335FFF]" />
            )}
          </button>

          <button
            type="button"
            onClick={openSettingsModal}
            className="flex items-center gap-1.5 px-1.5 py-1 rounded-lg hover:bg-white/10 transition-colors cursor-pointer"
            title="Robux Balance"
          >
            <RobuxIcon
              className="w-[22px] h-[22px] text-white"
              customUrl={assets.robuxIconUrl}
            />
            <span className="text-[15px] font-bold text-white tabular-nums">
              {formatNum(balance)}
            </span>
          </button>

          <button
            type="button"
            onClick={openSettingsModal}
            className="p-1.5 rounded-lg text-[#E4E6EB] hover:text-white hover:bg-white/10 transition-colors cursor-pointer"
            title="Settings & Custom Icons"
          >
            <Settings className="w-5 h-5" />
          </button>
        </div>
      </header>

      {/* ====================================================================
          BODY LAYOUT: LEFT SIDEBAR + MAIN ROBUX PAGE
         ==================================================================== */}
      <div className="flex flex-1 min-h-0 relative">
        {mobileSidebarOpen && (
          <div
            className="fixed inset-0 z-30 bg-black/60 lg:hidden"
            onClick={() => setMobileSidebarOpen(false)}
          />
        )}

        {/* LEFT SIDEBAR (Matches Roblox's larger 230px sidebar) */}
        <aside
          className={`fixed lg:sticky top-12 left-0 z-30 h-[calc(100vh-3rem)] w-[235px] shrink-0 bg-[#121215] border-r border-[#23252C] flex flex-col justify-between overflow-y-auto transition-transform duration-200 ${
            mobileSidebarOpen ? 'translate-x-0' : '-translate-x-full lg:translate-x-0'
          }`}
        >
          <div className="p-3.5 space-y-2">
            {/* Profile Header */}
            <button
              type="button"
              onClick={openSettingsModal}
              className="w-full flex items-center gap-3 px-1 py-2 mb-2 rounded-lg hover:bg-white/5 transition-colors cursor-pointer text-left"
            >
              <AvatarCircle
                avatarUrl={profile.avatarUrl}
                name={profile.displayName}
                size="lg"
              />
              <div className="min-w-0">
                <p className="text-[15px] font-bold text-white truncate">
                  {profile.displayName}
                </p>
                <p className="text-[13px] text-[#B8BCC6] truncate">
                  @{profile.username}
                </p>
                <span className="inline-block mt-1 px-2 py-0.5 rounded-full bg-[#24262E] text-[11px] font-bold text-[#D5D7DD]">
                  Plus
                </span>
              </div>
            </button>

            {/* Navigation Items */}
            <nav className="space-y-1">
              {sidebarItems.map((item) => {
                const IconComp = item.icon;
                return (
                  <button
                    key={item.label}
                    type="button"
                    onClick={() => {
                      setMobileSidebarOpen(false);
                      if (item.onClick) item.onClick();
                    }}
                    className="w-full flex items-center justify-between px-2.5 py-2 rounded-lg text-[15px] font-bold text-white hover:bg-white/[0.06] transition-colors cursor-pointer"
                  >
                    <span className="flex items-center gap-3.5">
                      <IconComp className="w-[22px] h-[22px] text-[#E4E6EB] stroke-[1.9]" />
                      <span>{item.label}</span>
                    </span>
                    {item.badge && (
                      <span className="min-w-[20px] h-5 px-1.5 rounded-full bg-[#335FFF] text-white text-[11px] font-bold flex items-center justify-center">
                        {item.badge}
                      </span>
                    )}
                  </button>
                );
              })}
            </nav>

            {/* Sidebar Roblox Plus Promo Card (exact match to screenshots) */}
            <div className="pt-3">
              <div className="rounded-xl border border-[#2A2C35] bg-[#16171C] p-3.5 space-y-2.5">
                <PlusHexIcon
                  className="w-5 h-5 text-[#E4E6EB]"
                  customUrl={assets.plusIconUrl}
                />
                <p className="text-[13px] font-medium text-[#E4E6EB] leading-snug">
                  More fun for less Robux. Subscribe to Roblox Plus.
                </p>
                <button
                  type="button"
                  onClick={openSendModal}
                  className="text-[13px] font-bold text-white underline underline-offset-4 hover:text-[#D5D7DD] cursor-pointer"
                >
                  Subscribe
                </button>
              </div>
            </div>
          </div>
        </aside>

        {/* ==================================================================
            MAIN CONTENT AREA
           ================================================================== */}
        <main className="flex-1 min-w-0 relative overflow-x-hidden pb-14">
          {/* Subtle Wireframe Background */}
          <div
            className="absolute inset-x-0 top-0 h-[360px] pointer-events-none opacity-25"
            style={{
              backgroundImage:
                'radial-gradient(circle at 50% 25%, rgba(255,255,255,0.08) 0%, transparent 62%), linear-gradient(to right, rgba(255,255,255,0.04) 1px, transparent 1px), linear-gradient(to bottom, rgba(255,255,255,0.04) 1px, transparent 1px)',
              backgroundSize: '100% 100%, 34px 34px, 34px 34px',
            }}
          />

          {/* Top-Right Floating Robux + Send Pill */}
          <div className="relative z-10 flex justify-end px-4 sm:px-8 pt-4">
            <div className="inline-flex items-center gap-4 pl-4 pr-2.5 py-2 rounded-full bg-[#1A1C22] border border-[#2A2D36] shadow-lg">
              <button
                type="button"
                onClick={openSettingsModal}
                className="flex items-center gap-2 hover:opacity-80 transition-opacity cursor-pointer"
              >
                <RobuxIcon
                  className="w-6 h-6 text-white"
                  customUrl={assets.robuxIconUrl}
                />
                <span className="text-[22px] font-extrabold text-white tabular-nums leading-none">
                  {formatNum(balance)}
                </span>
              </button>

              <button
                type="button"
                onClick={openSendModal}
                className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-[10px] bg-[#2D303A] hover:bg-[#3A3E4B] active:bg-[#434856] text-white text-[13px] font-bold transition-colors cursor-pointer"
              >
                <Upload className="w-3.5 h-3.5 stroke-[2.4]" />
                Send
              </button>
            </div>
          </div>

          <div className="relative z-10 max-w-[820px] mx-auto px-4 sm:px-6">
            {/* Hero Title */}
            <div className="text-center pt-6 pb-12 sm:pt-8 sm:pb-14">
              <h1 className="text-[38px] sm:text-[50px] font-extrabold tracking-tight text-white leading-[1.08]">
                Enjoy up to 25%
                <br />
                more Robux
              </h1>
            </div>

            {/* ==============================================================
                SECTION 1: ROBUX PACKAGES (Unified Card matching screenshot)
               ============================================================== */}
            <section className="mb-12">
              <h2 className="text-[22px] font-extrabold text-white tracking-tight mb-4">
                Robux packages
              </h2>

              <div className="bg-[#16171C] border border-[#262932] rounded-2xl px-6 py-3 divide-y divide-white/[0.05]">
                {ALL_PACKAGES.map((pkg) => (
                  <div
                    key={pkg.robux}
                    className="py-3.5 flex flex-wrap sm:flex-nowrap items-center justify-between gap-3"
                  >
                    <div className="flex items-center gap-3.5 flex-wrap">
                      <div className="flex items-center gap-2.5 min-w-[125px]">
                        <RobuxIcon
                          className="w-6 h-6 text-white shrink-0"
                          customUrl={assets.robuxIconUrl}
                        />
                        <span className="text-[24px] font-extrabold text-white tabular-nums tracking-tight">
                          {formatNum(pkg.robux)}
                        </span>
                      </div>

                      <div className="flex items-center gap-1.5 text-[#9A9EA9] line-through text-[16px] font-semibold">
                        <RobuxIcon
                          className="w-4 h-4 opacity-75"
                          customUrl={assets.robuxIconUrl}
                        />
                        <span className="tabular-nums">{formatNum(pkg.oldRobux)}</span>
                      </div>

                      <span className="px-3 py-1 rounded-full bg-[#242730] text-[#E4E6EB] text-[12px] font-bold">
                        {pkg.bonus}
                      </span>

                      {pkg.forYou && (
                        <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-[#242730] text-[#E4E6EB] text-[12px] font-bold">
                          <Star className="w-3.5 h-3.5 fill-current" />
                          For you
                        </span>
                      )}
                    </div>

                    <button
                      type="button"
                      onClick={() => handleBuyPackage(pkg.robux)}
                      className={`w-full sm:w-44 h-11 rounded-[10px] text-white text-[14px] font-bold transition-colors cursor-pointer shrink-0 ${
                        pkg.forYou
                          ? 'bg-[#335FFF] hover:bg-[#2952E3]'
                          : 'bg-[#2B2E36] hover:bg-[#373B46]'
                      }`}
                    >
                      {pkg.price}
                    </button>
                  </div>
                ))}
              </div>
            </section>

            {/* ==============================================================
                SECTION 2: NEW ON ROBLOX
               ============================================================== */}
            <section className="mb-12">
              <div className="flex items-center justify-between mb-4">
                <div className="flex items-center gap-2.5">
                  <PlusHexIcon
                    className="w-6 h-6 text-white"
                    customUrl={assets.plusIconUrl}
                  />
                  <h2 className="text-[22px] font-extrabold text-white tracking-tight">
                    New on Roblox
                  </h2>
                </div>
                <button
                  type="button"
                  onClick={openSettingsModal}
                  className="text-[14px] font-semibold text-[#E4E6EB] underline underline-offset-4 hover:text-white cursor-pointer"
                >
                  Learn more
                </button>
              </div>

              <div className="relative">
                <div className="grid grid-cols-1 md:grid-cols-3 gap-3.5">
                  <div className="bg-[#16171C] border border-[#282B33] rounded-2xl p-4.5 flex flex-col justify-between">
                    <div>
                      <div className="flex items-center justify-between mb-4">
                        <span className="text-[15px] font-bold text-white">
                          Roblox Plus
                        </span>
                        <span className="text-[14px] font-bold text-white">$4.99</span>
                      </div>

                      <ul className="space-y-3 text-[13px] text-[#D5D7DD] mb-6">
                        <li className="flex items-start gap-2.5">
                          <Tag className="w-4 h-4 text-[#B8BCC6] shrink-0 mt-0.5" />
                          <span>Up to 20% off on items and avatars</span>
                        </li>
                        <li className="flex items-start gap-2.5">
                          <Gamepad2 className="w-4 h-4 text-[#B8BCC6] shrink-0 mt-0.5" />
                          <span>Free private servers</span>
                        </li>
                        <li className="flex items-start gap-2.5">
                          <RobuxIcon
                            className="w-4 h-4 text-[#B8BCC6] shrink-0 mt-0.5"
                            customUrl={assets.robuxIconUrl}
                          />
                          <span>Send Robux for free</span>
                        </li>
                        <li className="flex items-start gap-2.5">
                          <Paintbrush className="w-4 h-4 text-[#B8BCC6] shrink-0 mt-0.5" />
                          <span>Customize profile and app theme</span>
                        </li>
                      </ul>
                    </div>

                    <button
                      type="button"
                      onClick={openSendModal}
                      className="w-full h-11 rounded-[10px] bg-[#2B2E36] hover:bg-[#373B46] text-white text-[14px] font-bold transition-colors cursor-pointer"
                    >
                      $4.99/month
                    </button>
                  </div>

                  <div className="bg-[#16171C] border border-[#282B33] rounded-2xl p-4.5 flex flex-col justify-between">
                    <div>
                      <div className="flex items-center justify-between mb-4">
                        <span className="text-[15px] font-bold text-white">Plus 500</span>
                        <div className="flex items-center gap-1.5 text-[14px]">
                          <span className="text-[#8E929E] line-through">$9.98</span>
                          <span className="font-bold text-white">$8.99</span>
                        </div>
                      </div>

                      <ul className="space-y-3 text-[13px] text-[#D5D7DD] mb-6">
                        <li className="flex items-center gap-2.5">
                          <PlusHexIcon
                            className="w-4 h-4 text-[#B8BCC6] shrink-0"
                            customUrl={assets.plusIconUrl}
                          />
                          <span>Everything in Plus</span>
                        </li>
                        <li className="flex items-center gap-2.5">
                          <RobuxIcon
                            className="w-4 h-4 text-[#B8BCC6] shrink-0"
                            customUrl={assets.robuxIconUrl}
                          />
                          <span>+500 Robux every month</span>
                        </li>
                        <li className="flex items-center gap-2.5">
                          <PiggyBank className="w-4 h-4 text-[#B8BCC6] shrink-0" />
                          <span>$9.98 total value</span>
                        </li>
                      </ul>
                    </div>

                    <button
                      type="button"
                      onClick={() => handleBuyPackage(500)}
                      className="w-full h-11 rounded-[10px] bg-[#2B2E36] hover:bg-[#373B46] text-white text-[14px] font-bold transition-colors cursor-pointer"
                    >
                      $8.99/month
                    </button>
                  </div>

                  <div className="bg-[#16171C] border border-[#282B33] rounded-2xl p-4.5 flex flex-col justify-between">
                    <div>
                      <div className="flex items-center justify-between mb-4">
                        <span className="text-[15px] font-bold text-white">Plus 1000</span>
                        <div className="flex items-center gap-1.5 text-[14px]">
                          <span className="text-[#8E929E] line-through">$14.98</span>
                          <span className="font-bold text-white">$12.99</span>
                        </div>
                      </div>

                      <ul className="space-y-3 text-[13px] text-[#D5D7DD] mb-6">
                        <li className="flex items-center gap-2.5">
                          <PlusHexIcon
                            className="w-4 h-4 text-[#B8BCC6] shrink-0"
                            customUrl={assets.plusIconUrl}
                          />
                          <span>Everything in Plus</span>
                        </li>
                        <li className="flex items-center gap-2.5">
                          <RobuxIcon
                            className="w-4 h-4 text-[#B8BCC6] shrink-0"
                            customUrl={assets.robuxIconUrl}
                          />
                          <span>+1,000 Robux every month</span>
                        </li>
                        <li className="flex items-center gap-2.5">
                          <PiggyBank className="w-4 h-4 text-[#B8BCC6] shrink-0" />
                          <span>$14.98 total value</span>
                        </li>
                      </ul>
                    </div>

                    <button
                      type="button"
                      onClick={() => handleBuyPackage(1000)}
                      className="w-full h-11 rounded-[10px] bg-[#2B2E36] hover:bg-[#373B46] text-white text-[14px] font-bold transition-colors cursor-pointer"
                    >
                      $12.99/month
                    </button>
                  </div>
                </div>

                <button
                  type="button"
                  aria-label="Next"
                  className="hidden md:flex items-center justify-center w-9 h-9 rounded-full bg-white text-[#121215] shadow-lg absolute -right-4 top-1/2 -translate-y-1/2 hover:scale-105 transition-transform cursor-pointer"
                >
                  <ChevronRight className="w-5 h-5 stroke-[2.5]" />
                </button>
              </div>
            </section>

            {/* ==============================================================
                SECTION 3: FAQ ACCORDION
               ============================================================== */}
            <section className="mb-14">
              <h2 className="text-[22px] font-extrabold text-white tracking-tight mb-4">
                FAQ
              </h2>

              <div className="space-y-3">
                {FAQ_ITEMS.map((item, idx) => {
                  const isOpen = openFaq === idx;
                  return (
                    <div
                      key={item.q}
                      className="bg-[#16171C] border border-[#262932] rounded-xl overflow-hidden"
                    >
                      <button
                        type="button"
                        onClick={() => setOpenFaq(isOpen ? null : idx)}
                        className="w-full flex items-center justify-between px-5 py-4 text-left text-[15px] font-bold text-white hover:bg-white/[0.03] transition-colors cursor-pointer"
                      >
                        <span>{item.q}</span>
                        <ChevronDown
                          className={`w-5 h-5 text-[#B8BCC6] transition-transform ${
                            isOpen ? 'rotate-180' : ''
                          }`}
                        />
                      </button>
                      {isOpen && (
                        <div className="px-5 pb-4 text-[13.5px] text-[#B8BCC6] leading-relaxed">
                          {item.a}
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            </section>

            {/* ==============================================================
                FOOTER (Matches Official Roblox Footer)
               ============================================================== */}
            <footer className="pt-4 border-t border-[#23252C] space-y-6">
              <div className="flex flex-wrap items-center justify-center gap-x-5 gap-y-2.5 text-[14px] font-bold text-[#D5D7DD]">
                {[
                  'About Us',
                  'Jobs',
                  'Newsroom',
                  'Parents',
                  'Buy Gift Cards',
                  'Help',
                  'Terms',
                  'Accessibility',
                  'Privacy',
                  'Your Privacy Choices',
                  'Sitemap',
                ].map((link) => (
                  <button
                    key={link}
                    type="button"
                    className="hover:text-white transition-colors cursor-pointer"
                  >
                    {link}
                  </button>
                ))}
              </div>

              <div className="flex flex-col sm:flex-row items-center justify-between gap-4 pt-4 border-t border-[#23252C]">
                <button
                  type="button"
                  className="inline-flex items-center justify-between gap-6 px-3.5 py-2 rounded-lg bg-[#16171C] border border-[#323540] text-[13px] font-semibold text-white cursor-pointer"
                >
                  <span>English (United States)</span>
                  <ChevronDown className="w-4 h-4 text-[#9A9EA9]" />
                </button>

                <p className="text-[11px] text-[#9A9EA9] text-center sm:text-left leading-relaxed max-w-[520px]">
                  ©2026 Roblox Corporation. Roblox, the Roblox logo and Powering
                  Imagination are among our registered and unregistered trademarks
                  in the U.S. and other countries.
                </p>
              </div>
            </footer>
          </div>
        </main>
      </div>

      {/* TOAST NOTIFICATION */}
      {toastMsg && (
        <div className="fixed bottom-6 left-1/2 -translate-x-1/2 z-[60] px-4 py-2.5 rounded-xl bg-[#23262F] border border-[#383C4A] text-white text-[13px] font-semibold shadow-2xl flex items-center gap-2">
          <CheckCircle2 className="w-4 h-4 text-[#00D26A] shrink-0" />
          <span>{toastMsg}</span>
        </div>
      )}

      {/* ====================================================================
          MODAL 1: SEND ROBUX
         ==================================================================== */}
      {sendModalOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/65 backdrop-blur-[2px]"
          role="dialog"
          aria-modal="true"
          onClick={() => !isSending && setSendModalOpen(false)}
        >
          <div
            className="w-full max-w-[430px] bg-[#1B1D22] border border-[#2C2F38] rounded-2xl shadow-2xl overflow-hidden"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between px-5 pt-4 pb-3">
              <div className="flex items-center gap-2">
                {selectedFriend && (
                  <button
                    type="button"
                    disabled={isSending}
                    onClick={() => {
                      setSelectedFriend(null);
                      setSendError(null);
                    }}
                    className="p-1 -ml-1 rounded-lg text-[#B8BCC6] hover:text-white hover:bg-white/10 cursor-pointer"
                    aria-label="Back to search"
                  >
                    <ChevronLeft className="w-4 h-4" />
                  </button>
                )}
                <PlusHexIcon
                  className="w-5 h-5 text-white"
                  customUrl={assets.plusIconUrl}
                />
                <h2 className="text-[16px] font-bold text-white">Send Robux</h2>
              </div>

              <div className="flex items-center gap-3">
                <button
                  type="button"
                  onClick={openSettingsModal}
                  className="flex items-center gap-1.5 text-[14px] font-bold text-white hover:opacity-80 cursor-pointer"
                >
                  <RobuxIcon
                    className="w-4 h-4 text-white"
                    customUrl={assets.robuxIconUrl}
                  />
                  <span className="tabular-nums">{formatNum(balance)}</span>
                </button>
                <button
                  type="button"
                  disabled={isSending}
                  onClick={() => setSendModalOpen(false)}
                  className="p-1 rounded-lg text-[#B8BCC6] hover:text-white hover:bg-white/10 cursor-pointer"
                  aria-label="Close"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>
            </div>

            {!selectedFriend && (
              <div className="px-5 pb-5 space-y-3.5">
                <div className="relative">
                  <Search className="w-4 h-4 text-[#9A9EA9] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                  <input
                    ref={searchInputRef}
                    type="text"
                    placeholder="Search Roblox username"
                    value={friendSearch}
                    onChange={(e) => setFriendSearch(e.target.value)}
                    autoFocus
                    className="w-full h-10 pl-10 pr-9 rounded-full bg-[#14161A] border border-[#3A3E4A] text-[14px] text-white placeholder:text-[#8E929E] focus:outline-none focus:border-[#5C6170]"
                  />
                  {isSearchingRoblox ? (
                    <Loader2 className="w-4 h-4 text-[#8E929E] animate-spin absolute right-3.5 top-1/2 -translate-y-1/2" />
                  ) : (
                    friendSearch && (
                      <button
                        type="button"
                        onClick={() => setFriendSearch('')}
                        className="p-0.5 rounded-full text-[#8E929E] hover:text-white absolute right-3 top-1/2 -translate-y-1/2 cursor-pointer"
                        aria-label="Clear search"
                      >
                        <X className="w-3.5 h-3.5" />
                      </button>
                    )
                  )}
                </div>

                {/* CONFIRMATION BANNER UNDER SEARCH TEXTBOX */}
                {lastSentBanner && (
                  <div className="flex items-center justify-between gap-2 px-3.5 py-2.5 rounded-xl bg-[#00D26A]/12 border border-[#00D26A]/35 text-[13px] text-[#E8FFF3]">
                    <div className="flex items-center gap-2 min-w-0">
                      <CheckCircle2 className="w-4 h-4 text-[#00D26A] shrink-0" />
                      <span className="truncate font-semibold">
                        Sent {formatNum(lastSentBanner.amount)} Robux to{' '}
                        <strong className="text-white">
                          {lastSentBanner.username}
                        </strong>
                        !
                      </span>
                    </div>
                    <button
                      type="button"
                      onClick={() => setLastSentBanner(null)}
                      className="p-0.5 rounded hover:bg-white/10 text-[#9ADBB8] hover:text-white cursor-pointer shrink-0"
                      aria-label="Dismiss"
                    >
                      <X className="w-3.5 h-3.5" />
                    </button>
                  </div>
                )}

                <div className="space-y-3 max-h-[320px] overflow-y-auto pr-1">
                  {friendSearch.trim().length >= 2 && (
                    <div>
                      <p className="text-[12px] font-bold uppercase tracking-wider text-[#9A9EA9] mb-1.5 px-1">
                        Roblox Users
                      </p>

                      {isSearchingRoblox && uniqueLiveResults.length === 0 ? (
                        <div className="py-4 flex items-center justify-center gap-2 text-[13px] text-[#9A9EA9]">
                          <Loader2 className="w-4 h-4 animate-spin" />
                          <span>Searching Roblox...</span>
                        </div>
                      ) : uniqueLiveResults.length > 0 ? (
                        <div className="space-y-1">
                          {uniqueLiveResults.map((user) => (
                            <div
                              key={user.id}
                              onClick={() => selectUserForSend(user)}
                              className="w-full flex items-center justify-between px-2 py-2 rounded-xl hover:bg-white/[0.06] transition-colors cursor-pointer text-left group"
                            >
                              <div className="flex items-center gap-3 min-w-0">
                                <AvatarCircle
                                  avatarUrl={user.avatarUrl}
                                  name={user.displayName || user.username}
                                  size="md"
                                />
                                <div className="min-w-0">
                                  <div className="flex items-center gap-1.5">
                                    <span className="text-[14px] font-bold text-white truncate">
                                      {user.displayName || user.username}
                                    </span>
                                    {user.hasVerifiedBadge && (
                                      <BadgeCheck className="w-4 h-4 text-[#335FFF] shrink-0" />
                                    )}
                                    {user.hasPlus && (
                                      <PlusHexIcon
                                        className="w-3.5 h-3.5 text-[#A5A9B5] shrink-0"
                                        customUrl={assets.plusIconUrl}
                                      />
                                    )}
                                  </div>
                                  <p className="text-[12px] text-[#9A9EA9] truncate">
                                    @{user.username}
                                  </p>
                                </div>
                              </div>

                              <button
                                type="button"
                                onClick={(e) => handleAddFriendToList(user, e)}
                                className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-[#2B2E36] hover:bg-[#3A3E4B] text-[#E4E6EB] text-[12px] font-bold cursor-pointer shrink-0"
                              >
                                <UserPlus className="w-3.5 h-3.5" />
                                Add
                              </button>
                            </div>
                          ))}
                        </div>
                      ) : (
                        <p className="py-3 text-center text-[13px] text-[#9A9EA9]">
                          No Roblox users found for &ldquo;{friendSearch.trim()}&rdquo;
                        </p>
                      )}
                    </div>
                  )}

                  <div>
                    <p className="text-[14px] font-bold text-white mb-2 px-1">
                      My friends ({totalFriendsCount})
                    </p>

                    {isLoadingFriends && friends.length === 0 ? (
                      <div className="py-6 flex items-center justify-center gap-2 text-[13px] text-[#9A9EA9]">
                        <Loader2 className="w-4 h-4 animate-spin" />
                        <span>Loading real Roblox friends...</span>
                      </div>
                    ) : filteredFriends.length === 0 ? (
                      <div className="py-4 text-center text-[13px] text-[#9A9EA9]">
                        No matching friends in your list.
                      </div>
                    ) : (
                      <div className="space-y-1">
                        {filteredFriends.map((friend) => (
                          <button
                            key={friend.id}
                            type="button"
                            onClick={() => selectUserForSend(friend)}
                            className="w-full flex items-center justify-between px-2 py-2 rounded-xl hover:bg-white/[0.06] transition-colors cursor-pointer text-left group"
                          >
                            <div className="flex items-center gap-3 min-w-0">
                              <AvatarCircle
                                avatarUrl={friend.avatarUrl}
                                name={friend.displayName || friend.username}
                                size="md"
                              />
                              <div className="min-w-0">
                                <div className="flex items-center gap-1.5">
                                  <span className="text-[14px] font-bold text-white truncate">
                                    {friend.displayName || friend.username}
                                  </span>
                                  {friend.hasVerifiedBadge && (
                                    <BadgeCheck className="w-4 h-4 text-[#335FFF] shrink-0" />
                                  )}
                                  {friend.hasPlus && (
                                    <PlusHexIcon
                                      className="w-3.5 h-3.5 text-[#A5A9B5] shrink-0"
                                      customUrl={assets.plusIconUrl}
                                    />
                                  )}
                                </div>
                                <p className="text-[12px] text-[#9A9EA9] truncate">
                                  @{friend.username}
                                </p>
                              </div>
                            </div>
                            <ChevronRight className="w-4 h-4 text-[#6B707D] opacity-0 group-hover:opacity-100 transition-opacity shrink-0" />
                          </button>
                        ))}
                      </div>
                    )}
                  </div>
                </div>
              </div>
            )}

            {selectedFriend && (
              <form onSubmit={handleConfirmSend} className="px-5 pb-5 space-y-4">
                <div className="flex items-center gap-3 p-3 rounded-xl bg-[#14161A] border border-[#2A2D36]">
                  <AvatarCircle
                    avatarUrl={selectedFriend.avatarUrl}
                    name={selectedFriend.displayName || selectedFriend.username}
                    size="md"
                  />
                  <div className="min-w-0">
                    <div className="flex items-center gap-1.5">
                      <span className="text-[15px] font-bold text-white truncate">
                        {selectedFriend.displayName || selectedFriend.username}
                      </span>
                      {selectedFriend.hasVerifiedBadge && (
                        <BadgeCheck className="w-4 h-4 text-[#335FFF] shrink-0" />
                      )}
                      {selectedFriend.hasPlus && (
                        <PlusHexIcon
                          className="w-3.5 h-3.5 text-[#A5A9B5] shrink-0"
                          customUrl={assets.plusIconUrl}
                        />
                      )}
                    </div>
                    <p className="text-[12px] text-[#9A9EA9] truncate">
                      @{selectedFriend.username} · Free with Roblox Plus
                    </p>
                  </div>
                </div>

                <div>
                  <div className="flex items-center justify-between mb-1.5">
                    <label
                      htmlFor="modal-send-amt"
                      className="text-[12px] font-semibold text-[#B8BCC6]"
                    >
                      Amount
                    </label>
                    <button
                      type="button"
                      onClick={() => {
                        setSendAmount(String(balance));
                        setSendError(null);
                      }}
                      className="text-[12px] font-semibold text-[#6E8FFF] hover:underline cursor-pointer"
                    >
                      Max: {formatNum(balance)}
                    </button>
                  </div>

                  <div className="relative">
                    <RobuxIcon
                      className="w-5 h-5 text-white absolute left-3.5 top-1/2 -translate-y-1/2"
                      customUrl={assets.robuxIconUrl}
                    />
                    <input
                      id="modal-send-amt"
                      type="text"
                      inputMode="numeric"
                      placeholder="0"
                      autoFocus
                      value={sendAmount}
                      onChange={(e) => {
                        setSendAmount(e.target.value.replace(/[^0-9]/g, ''));
                        setSendError(null);
                      }}
                      className="w-full h-12 pl-11 pr-4 rounded-xl bg-[#14161A] border border-[#3A3E4A] text-[18px] font-extrabold text-white placeholder:text-[#6B707D] focus:outline-none focus:border-[#335FFF]"
                    />
                  </div>

                  <div className="grid grid-cols-4 gap-2 mt-2.5">
                    {[500, 1000, 2000, 5000].map((preset) => (
                      <button
                        key={preset}
                        type="button"
                        onClick={() => {
                          setSendAmount(String(preset));
                          setSendError(null);
                        }}
                        className="py-1.5 rounded-lg bg-[#262932] hover:bg-[#323642] text-[12px] font-bold text-[#E4E6EB] transition-colors cursor-pointer"
                      >
                        {formatNum(preset)}
                      </button>
                    ))}
                  </div>
                </div>

                <div>
                  <label
                    htmlFor="modal-send-note"
                    className="block text-[12px] font-semibold text-[#B8BCC6] mb-1.5"
                  >
                    Message (optional)
                  </label>
                  <input
                    id="modal-send-note"
                    type="text"
                    placeholder="Add a note..."
                    maxLength={60}
                    value={sendNote}
                    onChange={(e) => setSendNote(e.target.value)}
                    className="w-full h-10 px-3.5 rounded-xl bg-[#14161A] border border-[#3A3E4A] text-[13px] text-white placeholder:text-[#6B707D] focus:outline-none focus:border-[#335FFF]"
                  />
                </div>

                {sendError && (
                  <p className="text-[12px] font-medium text-red-400 bg-red-500/10 border border-red-500/25 rounded-xl px-3 py-2">
                    {sendError}
                  </p>
                )}

                <button
                  type="submit"
                  disabled={isSending}
                  className="w-full h-11 rounded-xl bg-[#335FFF] hover:bg-[#2952E3] text-white text-[14px] font-bold flex items-center justify-center gap-2 transition-colors disabled:opacity-60 cursor-pointer"
                >
                  {isSending ? (
                    <>
                      <Loader2 className="w-4 h-4 animate-spin" />
                      Sending Robux...
                    </>
                  ) : (
                    <>
                      <Upload className="w-4 h-4" />
                      Send {sendAmount ? `${formatNum(Number(sendAmount))} ` : ''}Robux
                    </>
                  )}
                </button>
              </form>
            )}
          </div>
        </div>
      )}

      {/* ====================================================================
          MODAL 2: SETTINGS (BALANCE, ACCOUNT SYNC & CUSTOM ICONS)
         ==================================================================== */}
      {settingsModalOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/65 backdrop-blur-[2px]"
          role="dialog"
          aria-modal="true"
          onClick={() => setSettingsModalOpen(false)}
        >
          <div
            className="w-full max-w-[440px] bg-[#1B1D22] border border-[#2C2F38] rounded-2xl shadow-2xl overflow-hidden"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between px-5 py-4 border-b border-[#2A2D36]">
              <h2 className="text-[15px] font-bold text-white">
                Account, Robux &amp; Custom Icons
              </h2>
              <button
                type="button"
                onClick={() => setSettingsModalOpen(false)}
                className="p-1 rounded-lg text-[#B8BCC6] hover:text-white hover:bg-white/10 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="p-5 space-y-5 max-h-[82vh] overflow-y-auto">
              <form onSubmit={handleSaveBalance} className="space-y-3">
                <label
                  htmlFor="custom-robux-input"
                  className="block text-[12px] font-semibold text-[#B8BCC6]"
                >
                  Robux Balance
                </label>
                <div className="relative">
                  <RobuxIcon
                    className="w-4 h-4 text-white absolute left-3.5 top-1/2 -translate-y-1/2"
                    customUrl={assets.robuxIconUrl}
                  />
                  <input
                    id="custom-robux-input"
                    type="text"
                    inputMode="numeric"
                    value={balanceInput}
                    onChange={(e) =>
                      setBalanceInput(e.target.value.replace(/[^0-9]/g, ''))
                    }
                    className="w-full h-10 pl-10 pr-3 rounded-xl bg-[#14161A] border border-[#3A3E4A] text-[15px] font-bold text-white focus:outline-none focus:border-[#335FFF]"
                  />
                </div>

                <div className="flex flex-wrap gap-1.5">
                  {[9, 2000, 24000, 67509, 1000000].map((preset) => (
                    <button
                      key={preset}
                      type="button"
                      onClick={() => setBalanceInput(String(preset))}
                      className="px-2.5 py-1 rounded-lg bg-[#262932] hover:bg-[#323642] text-[12px] font-bold text-[#E4E6EB] cursor-pointer"
                    >
                      {formatNum(preset)}
                    </button>
                  ))}
                </div>

                <button
                  type="submit"
                  className="w-full h-9 rounded-xl bg-[#335FFF] hover:bg-[#2952E3] text-white text-[13px] font-bold cursor-pointer"
                >
                  Save Robux Balance
                </button>
              </form>

              <form
                onSubmit={handleSyncProfile}
                className="pt-4 border-t border-[#2A2D36] space-y-2.5"
              >
                <label
                  htmlFor="sync-profile-input"
                  className="block text-[12px] font-semibold text-[#B8BCC6]"
                >
                  Your Roblox Account (fetches real avatar &amp; friends)
                </label>
                <div className="flex gap-2">
                  <input
                    id="sync-profile-input"
                    type="text"
                    placeholder="Roblox username..."
                    value={profileUsernameInput}
                    onChange={(e) => setProfileUsernameInput(e.target.value)}
                    className="flex-1 h-9 px-3 rounded-xl bg-[#14161A] border border-[#3A3E4A] text-[13px] text-white placeholder:text-[#6B707D] focus:outline-none focus:border-[#335FFF]"
                  />
                  <button
                    type="submit"
                    disabled={isLoadingProfile}
                    className="px-4 h-9 rounded-xl bg-[#2B2E36] hover:bg-[#373B46] text-white text-[13px] font-bold cursor-pointer disabled:opacity-60"
                  >
                    {isLoadingProfile ? '...' : 'Sync'}
                  </button>
                </div>
              </form>

              <div className="pt-4 border-t border-[#2A2D36] space-y-2.5">
                <label
                  htmlFor="quick-add-friend"
                  className="block text-[12px] font-semibold text-[#B8BCC6]"
                >
                  Add Real Roblox Friend by Username
                </label>
                <div className="flex gap-2">
                  <input
                    id="quick-add-friend"
                    type="text"
                    placeholder="Friend's Roblox username..."
                    value={quickAddUsername}
                    onChange={(e) => setQuickAddUsername(e.target.value)}
                    className="flex-1 h-9 px-3 rounded-xl bg-[#14161A] border border-[#3A3E4A] text-[13px] text-white placeholder:text-[#6B707D] focus:outline-none focus:border-[#335FFF]"
                  />
                  <button
                    type="button"
                    onClick={handleQuickAddByUsername}
                    className="px-4 h-9 rounded-xl bg-[#2B2E36] hover:bg-[#373B46] text-white text-[13px] font-bold cursor-pointer"
                  >
                    Add
                  </button>
                </div>
              </div>

              <div className="pt-4 border-t border-[#2A2D36] space-y-3">
                <div className="flex items-center justify-between">
                  <span className="flex items-center gap-1.5 text-[12px] font-bold text-white">
                    <ImageIcon className="w-3.5 h-3.5 text-[#9A9EA9]" />
                    Custom Icons &amp; Logo (URL or Upload)
                  </span>
                  <button
                    type="button"
                    onClick={() => {
                      setAssets(DEFAULT_ASSETS);
                      showToast('Icons reset to default');
                    }}
                    className="inline-flex items-center gap-1 text-[11px] font-semibold text-[#9A9EA9] hover:text-white cursor-pointer"
                  >
                    <RotateCcw className="w-3 h-3" />
                    Reset
                  </button>
                </div>

                {[
                  { key: 'logoUrl', label: 'Roblox Wordmark Logo' },
                  { key: 'robuxIconUrl', label: 'Robux Icon' },
                  { key: 'plusIconUrl', label: 'Roblox Plus Icon' },
                ].map((item) => (
                  <div key={item.key} className="space-y-1">
                    <label className="block text-[11px] font-semibold text-[#9A9EA9]">
                      {item.label}
                    </label>
                    <div className="flex gap-2">
                      <input
                        type="text"
                        placeholder="https://... or upload ->"
                        value={assets[item.key] || ''}
                        onChange={(e) =>
                          setAssets((prev) => ({
                            ...prev,
                            [item.key]: e.target.value,
                            ...(item.key === 'logoUrl' ? { logoInvert: false } : {}),
                          }))
                        }
                        className="flex-1 h-9 px-3 rounded-xl bg-[#14161A] border border-[#3A3E4A] text-[12px] text-white placeholder:text-[#6B707D] focus:outline-none focus:border-[#335FFF]"
                      />
                      <label className="px-3 h-9 rounded-xl bg-[#2B2E36] hover:bg-[#373B46] text-white text-[12px] font-bold flex items-center justify-center cursor-pointer shrink-0">
                        Upload
                        <input
                          type="file"
                          accept="image/*,.svg"
                          onChange={handleAssetFileUpload(item.key)}
                          className="hidden"
                        />
                      </label>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* ====================================================================
          MODAL 3: SENT ROBUX HISTORY
         ==================================================================== */}
      {historyModalOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/65 backdrop-blur-[2px]"
          role="dialog"
          aria-modal="true"
          onClick={() => setHistoryModalOpen(false)}
        >
          <div
            className="w-full max-w-[420px] bg-[#1B1D22] border border-[#2C2F38] rounded-2xl shadow-2xl overflow-hidden"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between px-5 py-4 border-b border-[#2A2D36]">
              <div className="flex items-center gap-2">
                <History className="w-4 h-4 text-[#B8BCC6]" />
                <h2 className="text-[15px] font-bold text-white">
                  Sent Robux History
                </h2>
              </div>
              <button
                type="button"
                onClick={() => setHistoryModalOpen(false)}
                className="p-1 rounded-lg text-[#B8BCC6] hover:text-white hover:bg-white/10 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="p-4 max-h-[340px] overflow-y-auto space-y-2">
              {history.length === 0 ? (
                <p className="py-10 text-center text-[13px] text-[#9A9EA9]">
                  No Robux sent yet. Click <strong>Send</strong> to transfer Robux to a friend.
                </p>
              ) : (
                history.map((tx) => (
                  <div
                    key={tx.id}
                    className="flex items-center justify-between p-3 rounded-xl bg-[#14161A] border border-[#262932]"
                  >
                    <div className="min-w-0">
                      <p className="text-[13px] font-bold text-white truncate">
                        Sent to {tx.recipient}
                      </p>
                      <p className="text-[11px] text-[#9A9EA9] truncate">
                        {tx.note || tx.id} · {tx.timestamp}
                      </p>
                    </div>
                    <div className="flex items-center gap-1 text-[13px] font-extrabold text-white shrink-0">
                      <span>-</span>
                      <RobuxIcon
                        className="w-3.5 h-3.5"
                        customUrl={assets.robuxIconUrl}
                      />
                      <span className="tabular-nums">{formatNum(tx.amount)}</span>
                    </div>
                  </div>
                ))
              )}
            </div>

            {history.length > 0 && (
              <div className="px-4 py-3 border-t border-[#2A2D36] flex justify-end">
                <button
                  type="button"
                  onClick={() => setHistory([])}
                  className="inline-flex items-center gap-1.5 text-[12px] font-semibold text-red-400 hover:text-red-300 cursor-pointer"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                  Clear history
                </button>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
