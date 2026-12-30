import { Locale, PlannerModuleId, ThemeId } from '../types/planner';

export interface PlannerContentCopy {
  daysShortMon: string[];
  daysFullMon: string[];
  daysShortSun: string[];
  daysFullSun: string[];
  months: string[];
  coverBadge: string;
  preparedFor: string;
  editionLabel: string;
  tocTitle: string;
  tocSubtitle: string;
  sectionLabel: string;
  pageLabel: string;
  notesTitle: string;
  notesPrompt: string;
  dailyQuoteLabel: string;
  watermarkText: string;
  quotes: string[];
  daily: {
    topPriorities: string;
    schedule: string;
    tasks: string;
    waterIntake: string;
    reflection: string;
    moodLabel: string;
    moods: string[];
  };
  weekly: {
    focusLabel: string;
    habitsLabel: string;
    notesLabel: string;
    winOfWeek: string;
  };
  monthly: {
    goalsLabel: string;
    keyDatesLabel: string;
    reviewLabel: string;
  };
  habit: {
    habitColumn: string;
    sampleHabits: string[];
    streakLabel: string;
    monthlyGoal: string;
  };
  budget: {
    summaryIncome: string;
    summaryExpense: string;
    summarySavings: string;
    dateCol: string;
    itemCol: string;
    categoryCol: string;
    amountCol: string;
    sampleCategories: string[];
    currencyHint: string;
  };
  meal: {
    breakfast: string;
    lunch: string;
    dinner: string;
    snacks: string;
    groceryTitle: string;
    groceryCats: string[];
  };
  fitness: {
    workoutCol: string;
    setsCol: string;
    durationCol: string;
    intensityCol: string;
    sampleActivities: string[];
    wellnessTitle: string;
    wellnessItems: string[];
  };
  study: {
    subjectCol: string;
    topicCol: string;
    dueCol: string;
    statusCol: string;
    examCountdown: string;
    pomodoroLabel: string;
    studyGoals: string;
  };
  wedding: {
    checklistTitle: string;
    vendorCol: string;
    contactCol: string;
    budgetCol: string;
    statusCol: string;
    sampleTasks: string[];
    guestSummary: string;
  };
  content: {
    dateCol: string;
    platformCol: string;
    hookCol: string;
    formatCol: string;
    statusCol: string;
    samplePlatforms: string[];
    campaignGoals: string;
  };
  gratitude: {
    morningPrompt: string;
    threeThings: string;
    proudOf: string;
    affirmation: string;
    eveningPrompt: string;
  };
  todo: {
    q1Title: string;
    q1Sub: string;
    q2Title: string;
    q2Sub: string;
    q3Title: string;
    q3Sub: string;
    q4Title: string;
    q4Sub: string;
    inboxTitle: string;
  };
}

export interface TranslationDict {
  langName: string;
  shortLang: string;
  currencyCode: 'USD' | 'IDR';
  currencySymbol: string;
  nav: {
    home: string;
    studio: string;
    templates: string;
    pricing: string;
    signIn: string;
    openStudio: string;
  };
  pwa: {
    installTitle: string;
    installSubtitle: string;
    installButton: string;
    dismiss: string;
    iosTitle: string;
    iosStep1: string;
    iosStep2: string;
    close: string;
    offlineBadge: string;
  };
  hero: {
    kicker: string;
    headline: string;
    subheadline: string;
    primaryCta: string;
    secondaryCta: string;
    liveThemeLabel: string;
    liveLangLabel: string;
    proofItems: string[];
    floatingCardTitle: string;
    floatingCardMeta: string;
  };
  howItWorks: {
    kicker: string;
    title: string;
    subtitle: string;
    steps: { num: string; title: string; desc: string }[];
  };
  bento: {
    kicker: string;
    title: string;
    subtitle: string;
    tryModule: string;
    freeLabel: string;
    proLabel: string;
  };
  comparison: {
    kicker: string;
    title: string;
    subtitle: string;
    colFeature: string;
    colManual: string;
    colPlanora: string;
    rows: { feature: string; manual: string; planora: string }[];
  };
  studio: {
    sidebarTitle: string;
    tabContent: string;
    tabDesign: string;
    tabPages: string;
    tabPreview: string;
    plannerTitle: string;
    plannerTitlePlaceholder: string;
    plannerSubtitle: string;
    plannerSubtitlePlaceholder: string;
    brandName: string;
    brandNamePlaceholder: string;
    year: string;
    month: string;
    contentLanguage: string;
    contentLanguageHint: string;
    paperSize: string;
    orientation: string;
    portrait: string;
    landscape: string;
    startDay: string;
    monday: string;
    sunday: string;
    themePresets: string;
    themeQuickPick: string;
    themeSeeAll: string;
    themeCategories: {
      all: string;
      minimal: string;
      warm: string;
      botanical: string;
      dark: string;
      vibrant: string;
    };
    customAccent: string;
    resetAccent: string;
    fontStyle: string;
    fontEditorial: string;
    fontModern: string;
    fontClassic: string;
    modulesHeading: string;
    modulesHint: string;
    lockedFreeHint: string;
    upgradeToUnlock: string;
    extrasHeading: string;
    extraCover: string;
    extraToc: string;
    extraQuote: string;
    extraNotes: string;
    pageOrderHeading: string;
    moveUp: string;
    moveDown: string;
    remove: string;
    saveDraft: string;
    draftSaved: string;
    exportBtn: string;
    freeWatermarkNote: string;
    pageOf: string;
    zoomIn: string;
    zoomOut: string;
    fitView: string;
    prevPage: string;
    nextPage: string;
    emptyPagesTitle: string;
    emptyPagesDesc: string;
    addStarterBtn: string;
    media: {
      sectionHint: string;
      modePreset: string;
      modePhoto: string;
      bgTitle: string;
      bgLockedDesc: string;
      bgDropTitle: string;
      bgDropSub: string;
      bgErrorType: string;
      bgErrorSize: string;
      placementLabel: string;
      placeCover: string;
      placeInner: string;
      placeBoth: string;
      placeHeader: string;
      fitLabel: string;
      fitCover: string;
      fitContain: string;
      fitTile: string;
      coverOpacity: string;
      innerOpacity: string;
      innerOpacityHint: string;
      blurLabel: string;
      overlayLabel: string;
      overlayNone: string;
      overlayLight: string;
      overlayDark: string;
      removePhoto: string;
      recentUploads: string;
      paletteTitle: string;
      paletteSub: string;
      matchColorsBtn: string;
      matchedNotice: string;
      logoTitle: string;
      logoStudioBadge: string;
      logoLockedDesc: string;
      unlockStudioBtn: string;
      logoDropTitle: string;
      logoDropSub: string;
      handleLabel: string;
      handlePlaceholder: string;
      logoPlacement: string;
      logoCoverFooter: string;
      logoCoverOnly: string;
      logoFooterOnly: string;
      logoAlign: string;
      alignLeft: string;
      alignCenter: string;
      alignRight: string;
      logoSize: string;
      logoOpacity: string;
      removeLogo: string;
    };
  };
  modules: Record<PlannerModuleId, { name: string; shortDesc: string; tag: string }>;
  themes: Record<ThemeId, { name: string; desc: string }>;
  exportModal: {
    title: string;
    subtitle: string;
    formatPdf: string;
    formatPdfDesc: string;
    formatDocx: string;
    formatDocxDesc: string;
    formatBundle: string;
    formatBundleDesc: string;
    recommended: string;
    summaryPages: string;
    summarySize: string;
    summaryLang: string;
    summaryWatermark: string;
    watermarkFree: string;
    watermarkNone: string;
    startExport: string;
    cancel: string;
    progressSteps: string[];
    doneTitle: string;
    doneSubtitle: string;
    downloadAgain: string;
    backToStudio: string;
    errorText: string;
  };
  footer: {
    tagline: string;
    product: string;
    markets: string;
    marketNote: string;
    copyright: string;
  };
  plannerContent: PlannerContentCopy;
}

export const TRANSLATIONS: Record<Locale, TranslationDict> = {
  en: {
    langName: 'English',
    shortLang: 'EN',
    currencyCode: 'USD',
    currencySymbol: '$',
    nav: {
      home: 'Overview',
      studio: 'Studio',
      templates: 'Templates',
      pricing: 'Pricing',
      signIn: 'Library',
      openStudio: 'Open Studio',
    },
    pwa: {
      installTitle: 'Install Planora Studio',
      installSubtitle: 'Add to your home screen for fast offline designing.',
      installButton: 'Install App',
      dismiss: 'Not now',
      iosTitle: 'Install on iPhone or iPad',
      iosStep1: '1. Tap the Share button in Safari.',
      iosStep2: '2. Scroll down and select Add to Home Screen.',
      close: 'Close',
      offlineBadge: 'Offline mode — local studio ready',
    },
    hero: {
      kicker: 'Printable PDF & editable Word (.docx)',
      headline: 'Design custom planners ready to print or sell — $14.99 once, no subscription.',
      subheadline:
        'Bundle daily schedules, habit trackers, budgets, and journals into a single book. Switch languages between English and Bahasa Indonesia in one click and export print-ready PDF or editable Word files.',
      primaryCta: 'Start Building',
      secondaryCta: 'See Pro $14.99 · Studio $29.99',
      liveThemeLabel: 'Cover theme',
      liveLangLabel: 'Preview language',
      proofItems: [
        '12 modular planner templates',
        'Real PDF & .docx export',
        'A4, A5 & US Letter sizes',
        'EN / ID bilingual output',
      ],
      floatingCardTitle: 'Quarterly Focus Book',
      floatingCardMeta: 'A4 Portrait · 14 pages · Ready to export',
    },
    howItWorks: {
      kicker: 'How it works',
      title: 'From blank page to print-ready book in three steps',
      subtitle: 'No design software required. Everything updates live inside your browser.',
      steps: [
        {
          num: '01.',
          title: 'Bundle your modules',
          desc: 'Pick from 12 structured templates—daily, weekly, budget, habit, study, wedding, or content—and reorder them into a cohesive book.',
        },
        {
          num: '02.',
          title: 'Style & localize',
          desc: 'Apply editorial cover themes, pick your paper size and start day, set brand credits for resellers, and choose English or Bahasa Indonesia output.',
        },
        {
          num: '03.',
          title: 'Export PDF or Word',
          desc: 'Generate a crisp multi-page PDF ready for home printing, or download a real editable Microsoft Word (.docx) file directly on your device.',
        },
      ],
    },
    bento: {
      kicker: 'Template library',
      title: 'Twelve structured layouts built for real routines',
      subtitle: 'Select any module to open it directly in the builder workspace.',
      tryModule: 'Open in Studio',
      freeLabel: 'Free',
      proLabel: 'Pro',
    },
    comparison: {
      kicker: 'Why Planora Studio',
      title: 'Skip repetitive formatting in Word and Canva',
      subtitle: 'Generate bilingual, consistently margined books in minutes instead of weekends.',
      colFeature: 'Workflow step',
      colManual: 'Manual layout',
      colPlanora: 'Planora Studio',
      rows: [
        {
          feature: 'Building a 10-page custom bundle',
          manual: '3–5 hours aligning grids',
          planora: 'Under 2 minutes with live preview',
        },
        {
          feature: 'Switching English ↔ Bahasa Indonesia',
          manual: 'Retype every day, month, and prompt',
          planora: 'Instant toggle, independent of UI language',
        },
        {
          feature: 'Print-ready PDF + editable .docx',
          manual: 'Maintain two separate source files',
          planora: 'Single config exports both formats',
        },
        {
          feature: 'Reseller branding (Etsy, Gumroad)',
          manual: 'Edit cover credits page by page',
          planora: 'One brand field updates cover and footers',
        },
      ],
    },
    studio: {
      sidebarTitle: 'Planner Builder',
      tabContent: 'Setup',
      tabDesign: 'Design',
      tabPages: 'Pages',
      tabPreview: 'Preview',
      plannerTitle: 'Cover title',
      plannerTitlePlaceholder: 'e.g. 2027 Executive Life Planner',
      plannerSubtitle: 'Cover subtitle',
      plannerSubtitlePlaceholder: 'e.g. Focus, Finance & Mindful Habits',
      brandName: 'Owner or brand name',
      brandNamePlaceholder: 'e.g. Arka Studio Goods',
      year: 'Year',
      month: 'Focus month',
      contentLanguage: 'Planner content language',
      contentLanguageHint: 'Generates headings, days, months, and prompts independently of the app UI language.',
      paperSize: 'Paper size',
      orientation: 'Orientation',
      portrait: 'Portrait',
      landscape: 'Landscape',
      startDay: 'Week starts on',
      monday: 'Monday',
      sunday: 'Sunday',
      themePresets: 'Cover & palette preset (12 themes)',
      themeQuickPick: 'Quick cover theme',
      themeSeeAll: 'See all 12',
      themeCategories: {
        all: 'All',
        minimal: 'Minimal',
        warm: 'Warm',
        botanical: 'Nature',
        dark: 'Dark',
        vibrant: 'Bold',
      },
      customAccent: 'Custom brand color',
      resetAccent: 'Reset',
      fontStyle: 'Typography style',
      fontEditorial: 'Editorial Serif',
      fontModern: 'Modern Sans',
      fontClassic: 'Classic Studio',
      modulesHeading: 'Include planner modules',
      modulesHint: 'Multi-select layouts to bundle into one printable book.',
      lockedFreeHint: 'Free includes Daily, Weekly, and Habit. Pro unlocks all 12 modules.',
      upgradeToUnlock: 'Unlock Pro — $14.99 once',
      extrasHeading: 'Book structure & extras',
      extraCover: 'Styled cover page',
      extraToc: 'Table of contents',
      extraQuote: 'Daily quote banner',
      extraNotes: 'Ruled notes page',
      pageOrderHeading: 'Page order',
      moveUp: 'Move up',
      moveDown: 'Move down',
      remove: 'Remove',
      saveDraft: 'Save draft',
      draftSaved: 'Draft saved locally',
      exportBtn: 'Export Planner',
      freeWatermarkNote: 'Free exports carry a small corner credit. Pro and Studio remove it.',
      pageOf: 'of',
      zoomIn: 'Zoom in',
      zoomOut: 'Zoom out',
      fitView: 'Reset zoom',
      prevPage: 'Previous',
      nextPage: 'Next',
      emptyPagesTitle: 'No pages selected yet',
      emptyPagesDesc: 'Toggle at least one module or extra page from the Setup panel to preview your planner.',
      addStarterBtn: 'Load starter bundle',
      media: {
        sectionHint: 'Changes apply only to your planner pages, PDF, and Word exports.',
        modePreset: 'Preset Theme',
        modePhoto: 'Custom Photo',
        bgTitle: 'Custom planner background photo',
        bgLockedDesc: 'Studio Reseller adds your own gallery photo as the planner background, with placement, opacity and blur controls. Pro uses the 12 built-in themes and brand colors.',
        bgDropTitle: 'Drop PNG, JPG, or WebP here',
        bgDropSub: 'Or click to browse · Max 10MB · Processed locally',
        bgErrorType: 'Please upload a PNG, JPG, or WebP image.',
        bgErrorSize: 'File is larger than 10MB. Please pick a smaller image.',
        placementLabel: 'Page placement',
        placeCover: 'Cover Only',
        placeInner: 'Inner Only',
        placeBoth: 'Both',
        placeHeader: 'Header Banner',
        fitLabel: 'Fit & layout',
        fitCover: 'Fill',
        fitContain: 'Fit',
        fitTile: 'Tile',
        coverOpacity: 'Cover opacity',
        innerOpacity: 'Inner page opacity',
        innerOpacityHint: 'Lower opacity keeps grids and handwriting easy to read when printed.',
        blurLabel: 'Soft blur',
        overlayLabel: 'Overlay tint',
        overlayNone: 'None',
        overlayLight: 'Light',
        overlayDark: 'Dark',
        removePhoto: 'Remove photo',
        recentUploads: 'Recent uploads',
        paletteTitle: 'Auto palette from photo',
        paletteSub: 'Extracted locally via canvas — click a swatch or apply directly.',
        matchColorsBtn: 'Match Planner Colors to Photo',
        matchedNotice: 'Planner accent updated',
        logoTitle: 'Brand / shop logo',
        logoStudioBadge: 'Studio Reseller',
        logoLockedDesc: 'Studio Reseller adds your transparent shop logo and website handle across covers and footers, with commercial resale rights.',
        unlockStudioBtn: 'Get Studio Reseller — $29.99 once',
        logoDropTitle: 'Upload PNG or JPG logo',
        logoDropSub: 'Transparent PNG recommended · Max 10MB',
        handleLabel: 'Brand handle or website',
        handlePlaceholder: '@yourshop · yourstore.com',
        logoPlacement: 'Logo placement',
        logoCoverFooter: 'Cover + Footer',
        logoCoverOnly: 'Cover Only',
        logoFooterOnly: 'Footer Only',
        logoAlign: 'Footer position',
        alignLeft: 'Left',
        alignCenter: 'Center',
        alignRight: 'Right',
        logoSize: 'Logo size',
        logoOpacity: 'Logo opacity',
        removeLogo: 'Remove logo',
      },
    },
    modules: {
      daily: { name: 'Daily Planner', shortDesc: 'Time-blocked hours, top 3 priorities, hydration, and reflection.', tag: 'Core' },
      weekly: { name: 'Weekly Schedule', shortDesc: 'Seven-day overview grid with weekly focus and habit checklist.', tag: 'Core' },
      monthly: { name: 'Monthly Calendar', shortDesc: 'Full month matrix with goals, deadlines, and end-of-month review.', tag: 'Calendar' },
      habit: { name: 'Habit Tracker', shortDesc: '31-day grid matrix to monitor routines, streaks, and monthly goals.', tag: 'Core' },
      budget: { name: 'Financial & Budget', shortDesc: 'Income vs. expense summary cards with structured ledger table.', tag: 'Finance' },
      meal: { name: 'Meal Planner', shortDesc: 'Weekly breakfast, lunch, dinner grid plus categorized grocery list.', tag: 'Lifestyle' },
      fitness: { name: 'Fitness & Wellness', shortDesc: 'Workout log, sets/reps, duration, sleep, and energy check-ins.', tag: 'Health' },
      study: { name: 'Study / Academic', shortDesc: 'Assignment tracker, exam countdown, and focus session blocks.', tag: 'Academic' },
      wedding: { name: 'Wedding / Event', shortDesc: 'Vendor directory, payment milestones, guest summary, and timeline.', tag: 'Event' },
      content: { name: 'Business / Content', shortDesc: 'Editorial calendar for platforms, hooks, formats, and publish status.', tag: 'Business' },
      gratitude: { name: 'Gratitude Journal', shortDesc: 'Guided morning & evening reflection prompts with affirmation space.', tag: 'Mindfulness' },
      todo: { name: 'To-Do & Priority Matrix', shortDesc: 'Eisenhower 4-quadrant grid paired with a quick brain-dump inbox.', tag: 'Focus' },
    },
    themes: {
      'minimal-editorial': { name: 'Minimalist Editorial', desc: 'Crisp warm paper with electric indigo accents.' },
      'monochrome-ink': { name: 'Monochrome Ink', desc: 'Gallery black-and-white editorial restraint.' },
      'pastel-aesthetic': { name: 'Pastel Aesthetic', desc: 'Soft lavender cover paired with calm ink tones.' },
      'sakura-blush': { name: 'Sakura Blush', desc: 'Soft rose blush cover with warm plum details.' },
      'terracotta-warm': { name: 'Terracotta Warm', desc: 'Sun-baked clay cover with creamy paper stock.' },
      'espresso-craft': { name: 'Espresso Craft', desc: 'Roasted coffee cover with caramel sand lines.' },
      'botanical-sage': { name: 'Botanical Sage', desc: 'Deep forest cover with muted sage linework.' },
      'ocean-mist': { name: 'Ocean Mist', desc: 'Coastal slate cover with calm teal grid lines.' },
      'lavender-cloud': { name: 'Lavender Cloud', desc: 'Dusk periwinkle cover with soft violet accents.' },
      'retro-pop': { name: 'Retro Pop', desc: 'Energetic butter yellow cover with coral accents.' },
      'dark-luxe': { name: 'Dark Luxe', desc: 'Matte charcoal cover with warm brass highlights.' },
      'corporate-clean': { name: 'Corporate Clean', desc: 'Executive navy cover with crisp cobalt grid lines.' },
    },
    exportModal: {
      title: 'Export your planner',
      subtitle: 'Files are generated locally in your browser with sharp margins and your selected language.',
      formatPdf: 'Print-ready PDF',
      formatPdfDesc: 'Vector-crisp multi-page layout ready for home printers or digital tablets.',
      formatDocx: 'Editable Word (.docx)',
      formatDocxDesc: 'Real Microsoft Word tables, headings, and checklists you can freely edit.',
      formatBundle: 'Both PDF + Word (.docx)',
      formatBundleDesc: 'Complete seller pack ideal for Etsy and Gumroad listings.',
      recommended: 'Best for sellers',
      summaryPages: 'Pages',
      summarySize: 'Format',
      summaryLang: 'Content language',
      summaryWatermark: 'Watermark',
      watermarkFree: 'Corner credit (Free)',
      watermarkNone: 'None (Pro / Studio)',
      startExport: 'Generate & Download',
      cancel: 'Cancel',
      progressSteps: [
        'Preparing page geometry and typography…',
        'Rendering localized modules and grids…',
        'Building print margins and headers…',
        'Packaging final file for download…',
      ],
      doneTitle: 'Your planner is ready',
      doneSubtitle: 'The download has started automatically. You can also save another copy below.',
      downloadAgain: 'Download again',
      backToStudio: 'Back to Studio',
      errorText: 'Export could not complete. Please try again with fewer pages or reload.',
    },
    footer: {
      tagline: 'Modular digital planner studio built for independent creators and sellers worldwide.',
      product: 'Product',
      markets: 'Markets',
      marketNote: 'English & Bahasa Indonesia · Secure checkout by Gumroad',
      copyright: '© 2026 Planora Studio. All rights reserved.',
    },
    plannerContent: {
      daysShortMon: ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'],
      daysFullMon: ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'],
      daysShortSun: ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'],
      daysFullSun: ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'],
      months: [
        'January',
        'February',
        'March',
        'April',
        'May',
        'June',
        'July',
        'August',
        'September',
        'October',
        'November',
        'December',
      ],
      coverBadge: 'PERSONAL EDITION',
      preparedFor: 'Prepared for',
      editionLabel: 'Edition',
      tocTitle: 'Table of Contents',
      tocSubtitle: 'Your customized collection of spreads and tracking sheets.',
      sectionLabel: 'Section',
      pageLabel: 'Page',
      notesTitle: 'Notes & Ideas',
      notesPrompt: 'Capture sketches, meeting notes, and open thoughts.',
      dailyQuoteLabel: 'Daily Thought',
      watermarkText: 'Created with Planora Studio',
      quotes: [
        'Small consistent steps build remarkable years.',
        'Clarity begins the moment you write it down.',
        'Protect your focus like your most valuable resource.',
        'Progress grows where intention meets routine.',
      ],
      daily: {
        topPriorities: 'Top 3 Priorities',
        schedule: 'Hourly Schedule',
        tasks: 'To-Do Checklist',
        waterIntake: 'Hydration (8 glasses)',
        reflection: 'End-of-Day Reflection',
        moodLabel: 'Energy & Mood',
        moods: ['Great', 'Steady', 'Tired', 'Busy'],
      },
      weekly: {
        focusLabel: 'Weekly Focus',
        habitsLabel: 'Quick Habits',
        notesLabel: 'Weekly Notes',
        winOfWeek: 'Biggest Win This Week',
      },
      monthly: {
        goalsLabel: 'Monthly Goals',
        keyDatesLabel: 'Key Deadlines & Events',
        reviewLabel: 'Monthly Review',
      },
      habit: {
        habitColumn: 'Habit / Routine',
        sampleHabits: [
          'Morning walk (20 min)',
          'Read 15 pages',
          'Drink 2L water',
          'Deep focus block',
          'No screens before bed',
          'Journal 5 minutes',
        ],
        streakLabel: 'Streak',
        monthlyGoal: 'Goal',
      },
      budget: {
        summaryIncome: 'Total Income',
        summaryExpense: 'Total Expenses',
        summarySavings: 'Net Savings',
        dateCol: 'Date',
        itemCol: 'Description',
        categoryCol: 'Category',
        amountCol: 'Amount',
        sampleCategories: ['Salary', 'Groceries', 'Utilities', 'Transport', 'Savings', 'Dining'],
        currencyHint: 'USD ($)',
      },
      meal: {
        breakfast: 'Breakfast',
        lunch: 'Lunch',
        dinner: 'Dinner',
        snacks: 'Snacks',
        groceryTitle: 'Weekly Grocery List',
        groceryCats: ['Produce', 'Proteins', 'Pantry', 'Drinks'],
      },
      fitness: {
        workoutCol: 'Exercise / Activity',
        setsCol: 'Sets / Reps',
        durationCol: 'Duration',
        intensityCol: 'Intensity',
        sampleActivities: ['Warm-up mobility', 'Strength circuit', 'Zone 2 cardio', 'Core stability', 'Cooldown stretch'],
        wellnessTitle: 'Recovery Check-in',
        wellnessItems: ['Sleep (hrs)', 'Energy (1–10)', 'Steps', 'Soreness'],
      },
      study: {
        subjectCol: 'Course / Subject',
        topicCol: 'Assignment / Topic',
        dueCol: 'Due Date',
        statusCol: 'Status',
        examCountdown: 'Exam Countdown',
        pomodoroLabel: 'Focus Sessions (25m)',
        studyGoals: 'Key Learning Objectives',
      },
      wedding: {
        checklistTitle: 'Vendor & Planning Tracker',
        vendorCol: 'Vendor / Item',
        contactCol: 'Contact',
        budgetCol: 'Budget',
        statusCol: 'Status',
        sampleTasks: ['Venue booking', 'Catering tasting', 'Photography & video', 'Floral & decor', 'Invitations'],
        guestSummary: 'Guest Count & Seating Notes',
      },
      content: {
        dateCol: 'Publish Date',
        platformCol: 'Platform',
        hookCol: 'Topic / Hook',
        formatCol: 'Format',
        statusCol: 'Status',
        samplePlatforms: ['Instagram', 'TikTok', 'YouTube', 'Newsletter', 'LinkedIn'],
        campaignGoals: 'Monthly Campaign Targets',
      },
      gratitude: {
        morningPrompt: 'Today I am looking forward to…',
        threeThings: 'Three things I am grateful for today',
        proudOf: 'One thing I handled well',
        affirmation: 'Daily intention & affirmation',
        eveningPrompt: 'What brought me peace today?',
      },
      todo: {
        q1Title: 'Urgent & Important',
        q1Sub: 'Do first today',
        q2Title: 'Important, Not Urgent',
        q2Sub: 'Schedule on calendar',
        q3Title: 'Urgent, Less Important',
        q3Sub: 'Delegate or batch',
        q4Title: 'Later / Low Priority',
        q4Sub: 'Eliminate or revisit',
        inboxTitle: 'Quick Capture Inbox',
      },
    },
  },
  id: {
    langName: 'Bahasa Indonesia',
    shortLang: 'ID',
    currencyCode: 'IDR',
    currencySymbol: 'Rp',
    nav: {
      home: 'Beranda',
      studio: 'Studio',
      templates: 'Template',
      pricing: 'Harga',
      signIn: 'Perpustakaan',
      openStudio: 'Buka Studio',
    },
    pwa: {
      installTitle: 'Install ke Layar Utama',
      installSubtitle: 'Akses lebih cepat & bisa mendesain offline langsung dari HP.',
      installButton: 'Install Aplikasi',
      dismiss: 'Nanti saja',
      iosTitle: 'Install di iPhone atau iPad',
      iosStep1: '1. Ketuk tombol Bagikan (Share) di browser Safari.',
      iosStep2: '2. Gulir ke bawah lalu pilih Tambahkan ke Layar Utama.',
      close: 'Tutup',
      offlineBadge: 'Mode offline — studio lokal siap dipakai',
    },
    hero: {
      kicker: 'PDF siap cetak & Word (.docx) editable',
      headline: 'Buat planner custom siap cetak atau jual kembali.',
      subheadline:
        'Gabungkan jadwal harian, pelacak kebiasaan, anggaran keuangan, dan jurnal dalam satu buku. Ganti bahasa Indonesia atau Inggris sekali klik lalu unduh dalam format PDF maupun Word.',
      primaryCta: 'Mulai Membuat',
      secondaryCta: 'Lihat Harga',
      liveThemeLabel: 'Tema sampul',
      liveLangLabel: 'Bahasa pratinjau',
      proofItems: [
        '12 template planner modular',
        'Ekspor PDF & .docx asli',
        'Ukuran A4, A5 & US Letter',
        'Output dwibahasa ID / EN',
      ],
      floatingCardTitle: 'Buku Fokus Kuartalan',
      floatingCardMeta: 'A4 Potret · 14 halaman · Siap ekspor',
    },
    howItWorks: {
      kicker: 'Cara kerja',
      title: 'Dari halaman kosong menjadi buku siap cetak dalam tiga langkah',
      subtitle: 'Tidak perlu aplikasi desain rumit. Semua pratinjau berubah langsung di browser.',
      steps: [
        {
          num: '01.',
          title: 'Pilih & gabung modul',
          desc: 'Pilih dari 12 template terstruktur—harian, mingguan, keuangan, kebiasaan, belajar, pernikahan, atau konten—lalu atur urutannya.',
        },
        {
          num: '02.',
          title: 'Atur gaya & bahasa',
          desc: 'Pilih tema sampul, ukuran kertas, hari awal minggu, nama brand untuk reseller, serta bahasa isi planner (ID / EN).',
        },
        {
          num: '03.',
          title: 'Unduh PDF atau Word',
          desc: 'Hasilkan file PDF tajam siap cetak atau dokumen Microsoft Word (.docx) asli yang bebas diedit langsung di perangkatmu.',
        },
      ],
    },
    bento: {
      kicker: 'Koleksi template',
      title: 'Dua belas tata letak rapi untuk rutinitas nyata',
      subtitle: 'Klik modul mana saja untuk langsung membukanya di ruang kerja Studio.',
      tryModule: 'Buka di Studio',
      freeLabel: 'Gratis',
      proLabel: 'Pro',
    },
    comparison: {
      kicker: 'Mengapa Planora Studio',
      title: 'Hemat waktu tanpa merapikan tabel manual',
      subtitle: 'Susun buku planner dwibahasa dengan margin konsisten dalam hitungan menit.',
      colFeature: 'Tahap kerja',
      colManual: 'Format manual',
      colPlanora: 'Planora Studio',
      rows: [
        {
          feature: 'Membuat paket 10 halaman custom',
          manual: '3–5 jam menyusun garis & kolom',
          planora: 'Di bawah 2 menit dengan pratinjau langsung',
        },
        {
          feature: 'Ganti Bahasa Indonesia ↔ Inggris',
          manual: 'Ketik ulang hari, bulan, dan judul',
          planora: 'Sakelar instan terpisah dari bahasa aplikasi',
        },
        {
          feature: 'PDF siap cetak + Word editable',
          manual: 'Harus merawat dua file terpisah',
          planora: 'Satu konfigurasi mengekspor keduanya',
        },
        {
          feature: 'Branding reseller (Etsy, Gumroad)',
          manual: 'Ubah kredit sampul satu per satu',
          planora: 'Satu kolom brand memperbarui sampul & footer',
        },
      ],
    },
    studio: {
      sidebarTitle: 'Pembuat Planner',
      tabContent: 'Atur',
      tabDesign: 'Desain',
      tabPages: 'Halaman',
      tabPreview: 'Pratinjau',
      plannerTitle: 'Judul sampul',
      plannerTitlePlaceholder: 'mis. Planner Hidup Produktif 2027',
      plannerSubtitle: 'Subjudul sampul',
      plannerSubtitlePlaceholder: 'mis. Fokus, Keuangan & Kebiasaan Baik',
      brandName: 'Nama pemilik atau brand',
      brandNamePlaceholder: 'mis. Karya Ruang Studio',
      year: 'Tahun',
      month: 'Bulan fokus',
      contentLanguage: 'Bahasa isi planner',
      contentLanguageHint: 'Mengatur judul, hari, bulan, dan instruksi di file planner secara terpisah dari bahasa tampilan aplikasi.',
      paperSize: 'Ukuran kertas',
      orientation: 'Orientasi',
      portrait: 'Potret',
      landscape: 'Lanskap',
      startDay: 'Awal minggu',
      monday: 'Senin',
      sunday: 'Minggu',
      themePresets: 'Preset tema & warna (12 tema)',
      themeQuickPick: 'Pilih tema sampul cepat',
      themeSeeAll: 'Lihat semua 12',
      themeCategories: {
        all: 'Semua',
        minimal: 'Minimal',
        warm: 'Hangat',
        botanical: 'Alam',
        dark: 'Gelap',
        vibrant: 'Cerah',
      },
      customAccent: 'Warna brand khusus',
      resetAccent: 'Reset',
      fontStyle: 'Gaya tipografi',
      fontEditorial: 'Serif Editorial',
      fontModern: 'Sans Modern',
      fontClassic: 'Studio Klasik',
      modulesHeading: 'Pilih modul planner',
      modulesHint: 'Pilih beberapa template untuk digabung menjadi satu buku.',
      lockedFreeHint: 'Gratis mencakup Harian, Mingguan, dan Kebiasaan. Pro membuka 12 modul.',
      upgradeToUnlock: 'Buka Pro — $14.99 sekali bayar',
      extrasHeading: 'Struktur & halaman tambahan',
      extraCover: 'Halaman sampul bergaya',
      extraToc: 'Daftar isi otomatis',
      extraQuote: 'Kutipan harian',
      extraNotes: 'Halaman catatan bergaris',
      pageOrderHeading: 'Urutan halaman',
      moveUp: 'Geser atas',
      moveDown: 'Geser bawah',
      remove: 'Hapus',
      saveDraft: 'Simpan draf',
      draftSaved: 'Draf tersimpan di perangkat',
      exportBtn: 'Ekspor Planner',
      freeWatermarkNote: 'Ekspor gratis membawa kredit kecil di sudut. Pro dan Studio menghapusnya.',
      pageOf: 'dari',
      zoomIn: 'Perbesar',
      zoomOut: 'Perkecil',
      fitView: 'Reset zoom',
      prevPage: 'Sebelumnya',
      nextPage: 'Berikutnya',
      emptyPagesTitle: 'Belum ada halaman terpilih',
      emptyPagesDesc: 'Aktifkan minimal satu modul atau halaman tambahan dari panel Atur untuk melihat pratinjau.',
      addStarterBtn: 'Muat paket pemula',
      media: {
        sectionHint: 'Perubahan hanya berlaku pada halaman planner, file PDF, dan Word.',
        modePreset: 'Tema Preset',
        modePhoto: 'Foto Kustom',
        bgTitle: 'Foto latar halaman planner',
        bgLockedDesc: 'Studio Reseller menambahkan foto dari galerimu sendiri sebagai latar planner, dengan kontrol penempatan, opasitas, dan blur. Pro memakai 12 tema bawaan dan warna brand.',
        bgDropTitle: 'Seret PNG, JPG, atau WebP ke sini',
        bgDropSub: 'Atau klik untuk memilih · Maks 10MB · Proses lokal',
        bgErrorType: 'Format harus berupa gambar PNG, JPG, atau WebP.',
        bgErrorSize: 'Ukuran file melebihi 10MB. Pilih gambar lebih kecil.',
        placementLabel: 'Penempatan halaman',
        placeCover: 'Sampul Saja',
        placeInner: 'Halaman Isi',
        placeBoth: 'Keduanya',
        placeHeader: 'Banner Atas',
        fitLabel: 'Tata letak foto',
        fitCover: 'Penuh',
        fitContain: 'Pas',
        fitTile: 'Berulang',
        coverOpacity: 'Opasitas sampul',
        innerOpacity: 'Opasitas halaman isi',
        innerOpacityHint: 'Opasitas rendah menjaga garis, tabel, dan teks tetap jelas saat dicetak.',
        blurLabel: 'Blur lembut',
        overlayLabel: 'Lapisan warna',
        overlayNone: 'Tidak ada',
        overlayLight: 'Terang',
        overlayDark: 'Gelap',
        removePhoto: 'Hapus foto',
        recentUploads: 'Unggahan terbaru',
        paletteTitle: 'Palet warna otomatis dari foto',
        paletteSub: 'Diekstrak lokal lewat canvas — klik warna atau terapkan langsung.',
        matchColorsBtn: 'Sesuaikan Warna Planner dengan Foto',
        matchedNotice: 'Warna planner disesuaikan',
        logoTitle: 'Logo brand / toko',
        logoStudioBadge: 'Studio Reseller',
        logoLockedDesc: 'Studio Reseller menambahkan logo transparan toko dan akun/website di sampul serta footer planner, dengan hak jual ulang komersial.',
        unlockStudioBtn: 'Ambil Studio Reseller — $29.99 sekali bayar',
        logoDropTitle: 'Unggah logo PNG atau JPG',
        logoDropSub: 'Disarankan PNG transparan · Maks 10MB',
        handleLabel: 'Nama toko / website',
        handlePlaceholder: '@tokokamu · tokokamu.id',
        logoPlacement: 'Penempatan logo',
        logoCoverFooter: 'Sampul + Footer',
        logoCoverOnly: 'Sampul Saja',
        logoFooterOnly: 'Footer Saja',
        logoAlign: 'Posisi di footer',
        alignLeft: 'Kiri',
        alignCenter: 'Tengah',
        alignRight: 'Kanan',
        logoSize: 'Ukuran logo',
        logoOpacity: 'Opasitas logo',
        removeLogo: 'Hapus logo',
      },
    },
    modules: {
      daily: { name: 'Planner Harian', shortDesc: 'Jadwal per jam, 3 prioritas utama, minum air, dan refleksi.', tag: 'Inti' },
      weekly: { name: 'Jadwal Mingguan', shortDesc: 'Ringkasan tujuh hari dengan fokus mingguan dan ceklis kebiasaan.', tag: 'Inti' },
      monthly: { name: 'Kalender Bulanan', shortDesc: 'Matriks sebulan penuh dengan target, tenggat, dan evaluasi.', tag: 'Kalender' },
      habit: { name: 'Pelacak Kebiasaan', shortDesc: 'Grid 31 hari untuk memantau rutinitas, streak, dan target.', tag: 'Inti' },
      budget: { name: 'Keuangan & Anggaran', shortDesc: 'Ringkasan pemasukan vs pengeluaran serta tabel pencatatan.', tag: 'Keuangan' },
      meal: { name: 'Perencana Menu Makan', shortDesc: 'Jadwal sarapan, makan siang, malam, dan daftar belanja.', tag: 'Gaya Hidup' },
      fitness: { name: 'Kebugaran & Kesehatan', shortDesc: 'Log latihan, set/repetisi, durasi, kualitas tidur, dan energi.', tag: 'Kesehatan' },
      study: { name: 'Planner Belajar / Kuliah', shortDesc: 'Pelacak tugas, hitung mundur ujian, dan blok sesi fokus.', tag: 'Akademik' },
      wedding: { name: 'Planner Pernikahan / Acara', shortDesc: 'Daftar vendor, rincian anggaran, tamu, dan jadwal acara.', tag: 'Acara' },
      content: { name: 'Planner Bisnis / Konten', shortDesc: 'Kalender konten lintas platform, ide hook, dan status terbit.', tag: 'Bisnis' },
      gratitude: { name: 'Jurnal Syukur', shortDesc: 'Panduan refleksi pagi dan malam beserta kolom afirmasi.', tag: 'Refleksi' },
      todo: { name: 'To-Do & Matriks Prioritas', shortDesc: 'Matriks Eisenhower 4 kuadran dengan kotak catatan cepat.', tag: 'Fokus' },
    },
    themes: {
      'minimal-editorial': { name: 'Minimalis Editorial', desc: 'Kertas hangat bersih dengan aksen biru indigo.' },
      'monochrome-ink': { name: 'Monokrom Tinta', desc: 'Gaya hitam-putih galeri yang fokus dan bersih.' },
      'pastel-aesthetic': { name: 'Estetika Pastel', desc: 'Sampul lavender lembut dengan tipografi tenang.' },
      'sakura-blush': { name: 'Sakura Lembut', desc: 'Sampul merah muda pastel dengan aksen mawar hangat.' },
      'terracotta-warm': { name: 'Hangat Terakota', desc: 'Sampul tanah liat hangat dengan kertas krem lembut.' },
      'espresso-craft': { name: 'Kraft & Kopi', desc: 'Sampul cokelat espresso dengan aksen pasir karamel.' },
      'botanical-sage': { name: 'Botanical Sage', desc: 'Sampul hijau hutan dengan garis sage natural.' },
      'ocean-mist': { name: 'Kabut Samudra', desc: 'Sampul biru pesisir dengan garis teal menenangkan.' },
      'lavender-cloud': { name: 'Awan Lavender', desc: 'Sampul nila senja dengan aksen violet lembut.' },
      'retro-pop': { name: 'Retro Pop', desc: 'Sampul kuning cerah dengan aksen koral dinamis.' },
      'dark-luxe': { name: 'Dark Luxe', desc: 'Sampul hitam matte dengan sentuhan emas hangat.' },
      'corporate-clean': { name: 'Korporat Bersih', desc: 'Sampul biru navy tegas dengan grid presisi.' },
    },
    exportModal: {
      title: 'Ekspor planner kamu',
      subtitle: 'File dibuat langsung di browser dengan margin cetak rapi sesuai bahasa pilihan.',
      formatPdf: 'PDF Siap Cetak',
      formatPdfDesc: 'Tampilan multi-halaman tajam, cocok untuk dicetak atau dipakai di tablet.',
      formatDocx: 'Word Editable (.docx)',
      formatDocxDesc: 'Tabel, judul, dan ceklis asli Microsoft Word yang mudah diedit ulang.',
      formatBundle: 'Paket PDF + Word (.docx)',
      formatBundleDesc: 'Pilihan ideal untuk dijual di Etsy maupun Gumroad.',
      recommended: 'Favorit seller',
      summaryPages: 'Halaman',
      summarySize: 'Format',
      summaryLang: 'Bahasa isi',
      summaryWatermark: 'Watermark',
      watermarkFree: 'Kredit sudut (Gratis)',
      watermarkNone: 'Tidak ada (Pro / Studio)',
      startExport: 'Buat & Unduh File',
      cancel: 'Batal',
      progressSteps: [
        'Menyiapkan ukuran kertas dan tipografi…',
        'Menyusun modul dan grid bahasa pilihan…',
        'Mengatur margin cetak dan header…',
        'Mengemas file akhir untuk diunduh…',
      ],
      doneTitle: 'Planner siap digunakan',
      doneSubtitle: 'Unduhan telah dimulai otomatis. Kamu bisa menyimpan salinan tambahan di bawah.',
      downloadAgain: 'Unduh lagi',
      backToStudio: 'Kembali ke Studio',
      errorText: 'Proses ekspor gagal. Silakan coba lagi dengan jumlah halaman lebih sedikit.',
    },
    footer: {
      tagline: 'Studio pembuat planner digital modular untuk kreator dan seller lokal maupun global.',
      product: 'Produk',
      markets: 'Pasar',
      marketNote: 'Bahasa Indonesia & English · Checkout aman via Gumroad',
      copyright: '© 2026 Planora Studio. Hak cipta dilindungi.',
    },
    plannerContent: {
      daysShortMon: ['Sen', 'Sel', 'Rab', 'Kam', 'Jum', 'Sab', 'Min'],
      daysFullMon: ['Senin', 'Selasa', 'Rabu', 'Kamis', 'Jumat', 'Sabtu', 'Minggu'],
      daysShortSun: ['Min', 'Sen', 'Sel', 'Rab', 'Kam', 'Jum', 'Sab'],
      daysFullSun: ['Minggu', 'Senin', 'Selasa', 'Rabu', 'Kamis', 'Jumat', 'Sabtu'],
      months: [
        'Januari',
        'Februari',
        'Maret',
        'April',
        'Mei',
        'Juni',
        'Juli',
        'Agustus',
        'September',
        'Oktober',
        'November',
        'Desember',
      ],
      coverBadge: 'EDISI PERSONAL',
      preparedFor: 'Disusun untuk',
      editionLabel: 'Edisi',
      tocTitle: 'Daftar Isi',
      tocSubtitle: 'Rangkaian halaman planner dan lembar pelacak pilihanmu.',
      sectionLabel: 'Bagian',
      pageLabel: 'Hal.',
      notesTitle: 'Catatan & Ide',
      notesPrompt: 'Tuliskan gagasan, ringkasan rapat, atau rencana bebas.',
      dailyQuoteLabel: 'Kutipan Hari Ini',
      watermarkText: 'Dibuat dengan Planora Studio — Paket Gratis',
      quotes: [
        'Langkah kecil yang konsisten membangun tahun yang luar biasa.',
        'Kejelasan dimulai pada saat kamu menuliskannya.',
        'Jaga fokusmu seperti aset yang paling berharga.',
        'Kemajuan hadir saat niat baik bertemu kebiasaan harian.',
      ],
      daily: {
        topPriorities: '3 Prioritas Utama',
        schedule: 'Jadwal Harian',
        tasks: 'Daftar Tugas',
        waterIntake: 'Asupan Air (8 gelas)',
        reflection: 'Refleksi Malam Hari',
        moodLabel: 'Energi & Suasana Hati',
        moods: ['Segar', 'Stabil', 'Lelah', 'Padat'],
      },
      weekly: {
        focusLabel: 'Fokus Mingguan',
        habitsLabel: 'Ceklis Kebiasaan',
        notesLabel: 'Catatan Minggu Ini',
        winOfWeek: 'Pencapaian Terbaik Minggu Ini',
      },
      monthly: {
        goalsLabel: 'Target Bulanan',
        keyDatesLabel: 'Tanggal & Tenggat Penting',
        reviewLabel: 'Evaluasi Akhir Bulan',
      },
      habit: {
        habitColumn: 'Kebiasaan / Rutinitas',
        sampleHabits: [
          'Jalan pagi (20 menit)',
          'Baca buku 15 halaman',
          'Minum air 2 liter',
          'Blok fokus tanpa distraksi',
          'Bebas layar sebelum tidur',
          'Menulis jurnal 5 menit',
        ],
        streakLabel: 'Streak',
        monthlyGoal: 'Target',
      },
      budget: {
        summaryIncome: 'Total Pemasukan',
        summaryExpense: 'Total Pengeluaran',
        summarySavings: 'Tabungan Bersih',
        dateCol: 'Tanggal',
        itemCol: 'Keterangan',
        categoryCol: 'Kategori',
        amountCol: 'Nominal',
        sampleCategories: ['Gaji', 'Belanja', 'Tagihan', 'Transportasi', 'Tabungan', 'Makan'],
        currencyHint: 'IDR (Rp)',
      },
      meal: {
        breakfast: 'Sarapan',
        lunch: 'Makan Siang',
        dinner: 'Makan Malam',
        snacks: 'Camilan',
        groceryTitle: 'Daftar Belanja Mingguan',
        groceryCats: ['Sayur & Buah', 'Protein', 'Bahan Dapur', 'Minuman'],
      },
      fitness: {
        workoutCol: 'Latihan / Aktivitas',
        setsCol: 'Set / Rep',
        durationCol: 'Durasi',
        intensityCol: 'Intensitas',
        sampleActivities: ['Pemanasan & mobilitas', 'Latihan kekuatan', 'Kardio ringan', 'Latihan inti (core)', 'Pendinginan'],
        wellnessTitle: 'Cek Pemulihan',
        wellnessItems: ['Tidur (jam)', 'Energi (1–10)', 'Langkah', 'Pegal otot'],
      },
      study: {
        subjectCol: 'Mata Kuliah / Mapel',
        topicCol: 'Tugas / Topik',
        dueCol: 'Tenggat',
        statusCol: 'Status',
        examCountdown: 'Hitung Mundur Ujian',
        pomodoroLabel: 'Sesi Fokus (25 mnt)',
        studyGoals: 'Target Pemahaman Utama',
      },
      wedding: {
        checklistTitle: 'Pelacak Vendor & Persiapan',
        vendorCol: 'Vendor / Kebutuhan',
        contactCol: 'Kontak',
        budgetCol: 'Anggaran',
        statusCol: 'Status',
        sampleTasks: ['Sewa gedung / venue', 'Tes rasa katering', 'Foto & video', 'Dekorasi & bunga', 'Undangan'],
        guestSummary: 'Jumlah Tamu & Catatan Denah',
      },
      content: {
        dateCol: 'Tgl Tayang',
        platformCol: 'Platform',
        hookCol: 'Topik / Hook',
        formatCol: 'Format',
        statusCol: 'Status',
        samplePlatforms: ['Instagram', 'TikTok', 'YouTube', 'Newsletter', 'LinkedIn'],
        campaignGoals: 'Target Kampanye Bulanan',
      },
      gratitude: {
        morningPrompt: 'Hari ini saya menantikan…',
        threeThings: 'Tiga hal yang saya syukuri hari ini',
        proudOf: 'Satu hal yang sudah saya jalani dengan baik',
        affirmation: 'Niat & afirmasi hari ini',
        eveningPrompt: 'Apa yang memberi saya ketenangan hari ini?',
      },
      todo: {
        q1Title: 'Mendesak & Penting',
        q1Sub: 'Kerjakan lebih dulu',
        q2Title: 'Penting, Tidak Mendesak',
        q2Sub: 'Jadwalkan di kalender',
        q3Title: 'Mendesak, Kurang Penting',
        q3Sub: 'Delegasikan atau gabung',
        q4Title: 'Nanti / Prioritas Rendah',
        q4Sub: 'Tinjau ulang atau hapus',
        inboxTitle: 'Kotak Catatan Cepat',
      },
    },
  },
};

export function detectInitialLocale(): Locale {
  if (typeof window === 'undefined') return 'en';
  try {
    const saved = window.localStorage.getItem('planora_locale');
    if (saved === 'en' || saved === 'id') return saved;
  } catch {
    // ignore storage access issues
  }
  // English is the primary sales language; Indonesian is one toggle away.
  return 'en';
}
