import { bold, inEnglish as n } from './marks';

// Every text of the screen in English. ar.ts must have exactly the same keys: a missing one is a build error.
// A text with a name or a number in it is a function, so each language chooses its own order and plural.
// Names that come from the server go through n(), see marks.ts.
export const en = {
  locale: 'en-US', // for dates
  comma: ', ',
  none: '—',

  common: {
    actions: 'Actions',
    actionsFor: (name: string) => `Actions for ${n(name)}`,
    cancel: 'Cancel',
    close: 'Close',
    continue: 'Continue',
    tryAgain: 'Try again',
    loading: 'Loading…',
    saving: 'Saving…',
    saveChanges: 'Save changes',
    optional: '(optional)',
    toProfile: 'Go to your profile',
    signOut: 'Sign out',
    showPassword: 'Show password',
    hidePassword: 'Hide password',
    changePassword: 'Change password',
    passwordRules: 'At least 8 characters, with a capital letter and a number.',
    passwordInvalid: 'Use at least 8 characters, with a capital letter and a number.',
    emailInvalid: 'Enter a full email address, like name@company.com.',
    userName: 'User name',
    email: 'Email',
    status: 'Status',
    active: 'Active',
    inactive: 'Inactive',
    employee: 'Employee',
    code: 'Code',
    name: 'Name',
    company: 'Company',
    branch: 'Branch',
    department: 'Department',
    jobTitle: 'Job title',
    position: 'Position',
    reportsTo: 'Reports to',
  },

  // The two buttons in the header and above the sign-in form.
  display: {
    otherLanguage: 'العربية', // the name of a language is written in that language
    darkMode: 'Dark mode',
  },

  menu: { label: 'Main menu', open: 'Open the menu', close: 'Close the menu', dashboard: 'Dashboard', profile: 'Profile', people: 'People', teams: 'Teams', users: 'Logins' },

  // The browser tab. " - ERP" comes after it.
  titles: {
    signIn: 'Sign in',
    changePassword: 'Change password',
    dashboard: 'Dashboard',
    department: 'Department',
    profile: 'Profile',
    companies: 'Companies',
    branches: 'Branches',
    departments: 'Departments',
    jobTitles: 'Job titles',
    employees: 'Employees',
    teams: 'Teams',
    team: 'Team',
    users: 'Logins',
    forbidden: 'No access',
    notFound: 'Page not found',
  },

  roles: { SystemAdmin: 'System administrator', HrAdmin: 'HR administrator', Employee: 'Employee' },
  positions: { Owner: 'Owner', Manager: 'Manager', Supervisor: 'Supervisor', Employee: 'Employee' },

  errors: {
    noAnswer:
      "The ERP server isn't answering. Wait a moment, then try again. If it keeps happening, tell your system administrator.",
    sessionEnded: 'Your session has ended. Sign in again.',
    noAccess: "You don't have access to this.",
    notFound: "We couldn't find this record. Someone may have removed it.",
    tooManyTries: 'Too many tries. Wait a minute, then try again.',
    unknown: 'Something went wrong on the server. Try again in a moment.',
    pageNotLoaded: "Couldn't open this page. Check your connection, then reload the page.",
  },

  discard: {
    title: 'Discard your changes?',
    message: "You haven't saved what you typed, and it will be lost.",
    confirm: 'Discard',
    keep: 'Keep editing',
    leaveTitle: 'Leave this page?',
    leave: 'Leave page',
  },

  forbidden: {
    title: "You can't open this page",
    text: 'Your login has no access to it. If you need it for your work, ask your system administrator.',
  },
  notFound: {
    title: "This page doesn't exist",
    text: 'Check the address for a typo, or go back to where you were.',
    back: 'Go back',
  },

  pager: {
    rows: (first: number, last: number, total: number) => `${first} to ${last} of ${total}`,
    rowsPerPage: 'Rows per page',
    perPage: (size: number) => `${size} per page`,
    page: (page: number, last: number) => `Page ${page} of ${last}`,
    previous: 'Previous',
    next: 'Next',
  },

  bell: {
    title: 'Notifications',
    label: (unread: number) => (unread ? `Notifications, ${unread} not read` : 'Notifications'),
    markAllRead: 'Mark all as read',
    notRead: ', not read',
    empty: 'No notifications yet.',
    loadFailed: (reason: string) => `Couldn't load your notifications. ${reason}`,
    loading: 'Loading notifications…',
    older: 'Show older',
    today: 'Today,',
    yesterday: 'Yesterday,',
    comma: ',', // between the date and the time
  },

  signIn: {
    title: 'Sign in to ERP',
    userNameOrEmail: 'User name or email',
    userNameMissing: 'Enter your user name or email.',
    password: 'Password',
    passwordMissing: 'Enter your password.',
    submit: 'Sign in',
    submitting: 'Signing in…',
    refused: 'The user name or password is incorrect. Check them and try again.',
  },

  changePassword: {
    firstTitle: 'Choose your own password',
    firstText: 'You only do this once. It replaces the password you were given.',
    current: 'Current password',
    currentMissing: 'Enter your current password.',
    new: 'New password',
    again: 'New password again',
    different: "The new passwords don't match.",
    done: 'Password changed.',
  },

  profile: {
    roles: 'Login roles',
    noRoles: 'None yet. Ask your system administrator.',
    password: 'Password',
  },

  dashboard: {
    title: 'Dashboard',
    fromTo: (from: string, to: string) => `${from} to ${to}`,
    loadFailed: "Couldn't load your dashboard",
    loading: 'Loading your dashboard…',
    empty: 'Nothing to show here',
    emptyText:
      'The dashboard is for people who manage others, HR and system administrators. If your job has changed, ask HR to check your job title.',
    yourCompanies: 'Your companies',
    allCompanies: 'All companies',
    yourTeam: 'Your team',
    logins: 'Logins',
    openLogins: 'Open logins',
    active: 'Active',
    locked: 'Locked',
    disabled: 'Disabled',
    firstPassword: 'First password not changed',
    withoutLogin: 'Employees without a login',

    people: 'People',
    joinedThisMonth: 'Joined this month',
    leftThisMonth: 'Left this month',
    withoutManager: 'Departments without a manager',
    nobodyJoined: 'Nobody joined.',
    nobodyLeft: 'Nobody left.',
    movedInThisMonth: 'Moved in from another department',
    movedOutThisMonth: 'Moved to another department',
    movedIn: (count: number) => `${count} moved in`,
    movedOut: (count: number) => `${count} moved out`,

    noCompanies: 'There are no active companies yet.',
    noHireDate: (count: number) =>
      `Joined is counted from the hire date. ${count === 1 ? '1 person has none' : `${count} people have none`}, so this number can be too low.`,
    manager: 'Manager',
    supervisors: 'Supervisors',
    joined: 'Joined',
    left: 'Left',
    noManager: 'No manager',

    company: 'Company',
    chooseCompany: 'Choose a company',
    byCompany: 'People in each company',
    byDepartment: 'People in each department',
    largest: 'The largest departments',
    changes: 'Joined and left this month',
    noChanges: 'Nobody joined or left this month.',
    byJobTitle: 'People by job title',
    directReports: 'People who report to each manager',
    allDepartments: 'All departments',
    more: (count: number) => `${count} more in the table below`,
    shareOf: (percent: string, total: number) => `${percent} of ${total}`,
    joinedLeft: (joined: number, left: number) => `${joined} joined, ${left} left`,

    allLogins: 'All logins',
    status: 'Status of the logins',
    passwords: 'First passwords',
    passwordChanged: 'Chose their own password',
    withoutHireDate: (count: number) => `${count} without hire date`,
    noDepartments: 'No active departments yet.',

    peopleTable: 'People, each one under their manager',
    reportsTo: (name: string) => `Reports to ${n(name)}`,
    nobody: 'Nobody works here at the moment.',

    back: 'Back to dashboard',
    departmentFailed: "Couldn't open this department",
    loadingPeople: 'Loading the people…',
  },

  // The words that the lists share.
  list: {
    onlyHr: 'Only HR can make changes here.',
    searchCodeOrName: 'Search by code or name',
    searchName: 'Search by name',
    anyStatus: 'Any status',
    allCompanies: 'All companies',
    allBranches: 'All branches',
    allDepartments: 'All departments',
    filtersFailed: (reason: string) => `Couldn't load the filter choices. ${reason}`,
    checkSpelling: 'Check the spelling, or clear the filters to see everything.',
    clearFilters: 'Clear filters',
    edit: 'Edit',
    editOf: (name: string) => `Edit ${n(name)}`,
    activate: 'Activate',
    activateOf: (name: string) => `Activate ${n(name)}`,
    deactivate: 'Deactivate',
    deactivateOf: (name: string) => `Deactivate ${n(name)}`,
    deactivateTitle: (name: string) => `Deactivate ${n(name)}?`,
    keepActive: 'Keep active',
  },

  // The words that the forms share.
  form: {
    nameEn: 'English name',
    nameEnInvalid: (max: number) => `Enter a name in English, up to ${max} characters.`,
    nameAr: 'Arabic name',
    nameArInvalid: (max: number) => `Keep it under ${max} characters.`,
    codeInvalid: 'Use up to 20 English letters, numbers, dashes or underscores.',
    chooseCompany: 'Choose a company',
    companyMissing: 'Choose the company.',
    cantChangeLater: "You can't change this later.",
    choosePerson: 'Choose a person',
    loadAgain: 'Load again',
    loadAgainHint: 'Loading it again replaces what you typed here.',
  },

  companies: {
    title: 'Companies',
    add: 'Add company',
    edit: 'Edit company',
    loadFailed: "Couldn't load the companies",
    loading: 'Loading companies…',
    notFound: 'No companies found',
    empty: 'No companies yet',
    emptyText: 'Start with the parent company, then add the ones that belong to it.',
    parent: 'Parent company',
    noParent: 'None, this is the parent company',
    codeHint: 'Something short, like HO or ALX. We save it in capitals.',
    deactivateText:
      "You won't be able to add branches or departments to it. Nothing is deleted, and you can activate it again later.",
  },

  branches: {
    title: 'Branches',
    add: 'Add branch',
    edit: 'Edit branch',
    loadFailed: "Couldn't load the branches",
    loading: 'Loading branches…',
    notFound: 'No branches found',
    empty: 'No branches yet',
    emptyText: 'A branch is one of the places a company works from, such as Cairo or Alexandria.',
    deactivateText:
      "You won't be able to put departments in it. Nothing is deleted, and you can activate it again later.",
  },

  departments: {
    title: 'Departments',
    add: 'Add department',
    edit: 'Edit department',
    loadFailed: "Couldn't load the departments",
    loading: 'Loading departments…',
    notFound: 'No departments found',
    empty: 'No departments yet',
    emptyText: 'Every department belongs to a company. You can also tie it to one of the branches.',
    codeHint: 'Something short, like IT or HR. We save it in capitals.',
    noBranch: 'No branch',
    chooseCompanyFirst: 'Choose a company to see its branches.',
    deactivateText:
      "New work can't go to this department any more. Nothing is deleted, and you can activate it again later.",
  },

  // The teams of a department. The Key Person gets the tickets of the team and gives them out.
  teams: {
    title: 'Teams',
    add: 'Add team',
    edit: 'Edit team',
    onlyLeads: 'Only the manager and supervisors of a department change its teams.',
    loadFailed: "Couldn't load the teams",
    loading: 'Loading teams…',
    notFound: 'No teams found',
    empty: 'No teams yet',
    emptyText: 'A team is a group of people in your department. It gets tickets, and its Key Person gives them out.',
    keyPerson: 'Key Person',
    noKeyPerson: 'No Key Person',
    member: 'Member',
    people: 'People',
    inTheTeam: 'In the team',
    notActive: 'Not active',
    isNew: 'Not active yet',
    closed: 'Closed',

    // The form.
    nameHint: 'The team belongs to your department.',
    description: 'Description',
    descriptionInvalid: (max: number) => `Keep it to ${max} characters at most.`,

    // The page of one team.
    back: 'Back to teams',
    openFailed: "Couldn't open this team",
    loadingOne: 'Loading the team…',
    notActiveYet: 'This team is not active yet',
    stepPeople: 'Add the people of the team.',
    stepKeyPerson: "Choose the Key Person, with Actions next to their name. They get the team's tickets and give them out.",
    stepActivate: 'Activate the team.',
    stepDone: 'Done.',
    activate: 'Activate team',
    chooseBelow: 'The team stays active. Choose one of its members below, with Actions.',
    addFirst: 'The team stays active. Add people first, then choose one of them.',
    nobody: 'Nobody is in this team.',
    makeKeyPerson: 'Make Key Person',
    makeKeyPersonOf: (name: string) => `Make ${n(name)} the Key Person`,
    replaceTitle: (name: string) => `Make ${n(name)} the Key Person?`,
    replaceText: (old: string) => `${n(old)} stays in the team as a member. Both get a notification.`,
    replace: 'Change Key Person',
    keepKeyPerson: (old: string) => `Keep ${n(old)}`,

    remove: 'Remove from team',
    removeOf: (name: string) => `Remove ${n(name)} from the team`,
    removeTitle: (name: string) => `Remove ${n(name)} from the team?`,
    removeText: 'They stay in the department and get a notification. You can add them again later.',
    keepInTeam: 'Keep in team',
    chooseAnotherFirst: 'To remove the Key Person, choose another one first.',

    // Close a team, and open it again.
    close: 'Close team',
    closeTitle: (name: string) => `Close ${n(name)}?`,
    closeText:
      'Everyone leaves the team and gets a notification that it was closed. You can open it again later, but nobody comes back by themselves.',
    reason: 'Reason',
    reasonHint: 'Only the manager and supervisors of the department see it.',
    reasonMissing: 'Enter the reason.',
    closedOn: (date: string, name: string | null) => (name ? `Closed on ${date} by ${n(name)}.` : `Closed on ${date}.`),
    openAgainTitle: 'Do you need this team again?',
    openAgainText: "The people who were in it don't come back by themselves.",
    stepOpenAgain: 'Open the team again.',
    openAgain: 'Open team again',

    // Add people.
    addPeople: 'Add people',
    whoCanJoin: 'Supervisors and employees of the department',
    searchPeople: 'Search by name, code or job title',
    loadingPeople: 'Loading the people of the department…',
    peopleFailed: (reason: string) => `Couldn't load the people. ${reason}`,
    nobodyLeft: 'Everyone in the department who can join is in the team already.',
    noMatch: 'Nobody matches this search.',
    chosen: (count: number) => (count === 1 ? '1 person chosen' : `${count} people chosen`),
    personMissing: 'Choose at least one person.',
    tooMany: (max: number) => `Add at most ${max} people at a time.`,
  },

  jobTitles: {
    title: 'Job titles',
    add: 'Add job title',
    edit: 'Edit job title',
    loadFailed: "Couldn't load the job titles",
    loading: 'Loading job titles…',
    notFound: 'No job titles found',
    empty: 'No job titles yet',
    emptyText: 'All companies use the same job titles, so you only need to add each one once.',
    choosePosition: 'Choose a position',
    positionMissing: 'Choose the position.',
    positionHint:
      "This decides who people with this title report to. You can't change it once someone has the title.",
    deactivateText:
      "You won't be able to give it to anyone new. Nothing is deleted, and you can activate it again later.",
  },

  employees: {
    title: 'Employees',
    add: 'Add employee',
    edit: 'Edit employee',
    loadFailed: "Couldn't load the employees",
    loading: 'Loading employees…',
    notFound: 'No employees found',
    empty: 'No employees yet',
    emptyText: 'Start with the company owner. Everyone else reports up to them.',
    noLogin: 'No login yet',
    left: (date: string) => `Left ${date}`,
    hired: (date: string) => `Hired ${date}`,
    changePosition: 'Change position',
    changePositionOf: (name: string) => `Change position of ${n(name)}`,

    transfer: 'Transfer',
    transferOf: (name: string) => `Transfer ${n(name)}`,
    oldCode: (code: string) => `Was ${n(code)}`,

    // The message above the list after a change.
    added: (name: string, code: string) => `${bold(n(name))} was added. The employee code is ${bold(n(code))}.`,
    moved: (name: string, title: string, manager: string | null) =>
      `${bold(n(name))} is now ${n(title)} and reports to ${n(manager)}.`,
    hasLeft: (name: string, date: string) =>
      `${bold(n(name))} is no longer active. The last working day was ${date}.`,
    loginDisabled: 'The login is disabled.',
    isBack: (name: string, manager: string | null) => `${bold(n(name))} is active again and reports to ${n(manager)}.`,
    loginStaysDisabled: 'The login stays disabled until the system admin enables it.',
    transferred: (name: string, code: string, department: string, company: string) =>
      `${bold(n(name))} now works in ${n(department)}, ${n(company)}. The new employee code is ${bold(n(code))}.`,
    oldCodeFinds: (code: string) => `The old code ${n(code)} still works in the search.`,
    reportsToNow: (manager: string) => `Reports to ${n(manager)}.`,
    nowReportTo: (name: string) => `These people now report to ${n(name)}:`,
    haveNewManager: 'These people have a new manager:',

    // The form.
    chooseDepartment: 'Choose a department',
    departmentMissing: 'Choose the department.',
    chooseCompanyFirst: 'Choose a company to see its departments.',
    codeHint: 'The employee code comes from the company and department.',
    chooseJobTitle: 'Choose a job title',
    jobTitleMissing: 'Choose the job title.',
    ownerHint: "The owner doesn't report to anyone.",
    samePosition: (position: string) => `Only ${position} titles are here.`,
    forPromotion: 'For a promotion, use Change position.',
    managerMissing: 'Choose who this person reports to.',
    chooseBothFirst: 'Choose a department and a job title first.',
    managerFilled: 'Filled in for you. Nobody else fits this job title and department.',
    hireDate: 'Hire date',

    // Change position, leaving and coming back.
    now: (title: string, position: string, department: string, manager: string | null) =>
      `Now ${n(title)} (${position}) in ${n(department)}, reports to ${n(manager)}.`,
    worksAt: (title: string, department: string, company: string) =>
      `${n(title)} in ${n(department)}, ${n(company)}`,
    newJobTitle: 'New job title',
    otherTitleHint: (position: string) => `For another ${position} title, use Edit.`,
    checking: 'Checking who this affects…',
    willReportTo: (name: string) => `These people will report to ${n(name)}:`,
    codeAndRolesStay: 'The employee code and the login roles stay the same.',
    reportsToday: (name: string) => `People who report to ${n(name)} today`,
    fromNowOn: 'From now on they report to:',
    everyoneBelow: 'Everyone below',
    chooseForEach: 'Choose for each person',
    noChange: '(no change)',
    personMissing: 'Choose a person.',

    transferTitle: 'Transfer employee',
    newDepartment: 'New department',
    noOtherDepartment: 'This company has no other active department.',
    newCodeHint: 'The new department gives a new employee code. The old one is kept.',
    transferDay: 'Day of the transfer',
    transferDayMissing: 'Enter the day of the transfer.',
    transferDayInFuture: "The day of the transfer can't be in the future.",
    transferDayBeforeHire: "The day of the transfer can't be before the hire date.",
    stayBehind: (department: string) => `They stay in ${n(department)}.`,
    loginStays: 'The login, the password and the login roles stay the same.',

    leavingTitle: 'Deactivate employee',
    lastDay: 'Last working day',
    lastDayMissing: 'Enter the last working day.',
    lastDayInFuture: "The last working day can't be in the future.",
    lastDayBeforeHire: "The last working day can't be before the hire date.",
    signedOutAtOnce: (name: string) => `${n(name)} is signed out at once and can't sign in from now on.`,
    recordStays: 'Nothing is deleted. The record and the employee code stay.',

    returningTitle: 'Activate employee',
    firstDayBack: 'First day back',
    firstDayMissing: 'Enter the first day back.',
    firstDayInFuture: "The first day back can't be in the future.",
    firstDayBeforeLeaving: "The first day back can't be before the last working day.",
    lastDayWas: (date: string) => `The last working day was ${date}.`,
    codeAndTitleStay: 'The employee code and the job title stay the same.',
    noLoginYet: 'There is no login yet, so the system admin gets a message to create one.',
  },

  users: {
    title: 'Logins',
    create: 'Create login',
    creating: 'Creating…',
    createHr: 'Create HR login',
    search: 'Search name, email or employee code',
    all: 'All logins',
    inUse: 'In use',
    disabled: 'Disabled',
    locked: 'Locked',
    loadFailed: "Couldn't load the logins",
    loading: 'Loading logins…',
    notFound: 'No logins found',
    empty: 'No logins yet',
    role: 'Role',
    notLinked: 'Not linked',
    link: 'Link to employee',
    linkOf: (userName: string) => `Link ${userName} to an employee`,
    linking: 'Linking…',
    linkText: (userName: string) =>
      `Who uses the login ${bold(userName)}? They keep the access they have and get the employee pages too. You can't undo this here.`,
    lockedText: 'Too many wrong passwords. Unlocks after 5 minutes.',
    unlock: 'Unlock now',
    unlockOf: (userName: string) => `Unlock ${userName} now`,
    firstPassword: "Hasn't changed the first password",
    enable: 'Enable',
    enableOf: (userName: string) => `Enable ${userName}`,
    disable: 'Disable',
    disableOf: (userName: string) => `Disable ${userName}`,
    disableTitle: (name: string) => `Disable the login of ${n(name)}?`,
    disableText:
      "They are signed out at once and can't sign in until you enable the login again. Nothing is deleted.",
    disableConfirm: 'Disable login',
    keepOn: 'Keep it on',

    // The message above the list, and what the bell says when there is nothing to do.
    created: (userName: string, employee: string | null) =>
      `The login ${bold(userName)}${employee ? ` for ${n(employee)}` : ''} is ready. Pass on the user name and the first password. They will choose their own password when they sign in.`,
    passwordReset: (userName: string, employee: string | null) =>
      `The password of ${bold(userName)}${employee ? ` for ${n(employee)}` : ''} is reset. Give them the new password yourself, because the system doesn't send it. They must change it at the next sign-in.`,
    hasLogin: (name: string) => `${n(name)} already has a login.`,
    notActive: (name: string) => `${n(name)} is no longer active, so they don't need a login.`,

    // The forms.
    forLogin: (userName: string, employee: string | null) =>
      `For the login ${bold(userName)}${employee ? `, used by ${n(employee)}` : ''}.`,
    hrText:
      "For whoever in HR sets up the companies and employees. They don't need an employee record yet. You can link one later.",
    userNameInvalid: 'Use 3 to 30 English letters, numbers, dots, dashes or underscores.',
    emailFilled: 'Taken from the employee record. Change it if the login needs another one.',
    firstPasswordLabel: 'First password',
    firstPasswordHint: "They'll choose their own when they first sign in.",

    changeRoles: 'Change roles',
    changeRolesOf: (userName: string) => `Change roles of ${userName}`,
    rolesText: "The change works at once. They don't have to sign in again.",
    roles: 'Roles',
    systemAdminHint: 'Creates logins, changes roles and resets passwords.',
    hrAdminHint: 'Sets up companies, departments and job titles, and adds employees.',
    employeeRoleOn: 'Always on, because this login belongs to an employee.',
    employeeRoleOff: 'Comes by itself when you link this login to an employee.',
    roleMissing: 'Choose at least one role.',
    saveRoles: 'Save roles',
    giveUpTitle: 'Stop being a system administrator?',
    giveUpText:
      "This is your own login. You won't be able to open Logins any more, and only another system administrator can give the role back.",
    giveUp: 'Remove my role',
    keepRole: 'Keep my role',

    resetPassword: 'Reset password',
    resetPasswordOf: (userName: string) => `Reset password of ${userName}`,
    resetting: 'Resetting…',
    resetText: 'The old password stops working, and they are signed out everywhere.',
    resetDisabled:
      "This login is disabled. It stays disabled, so they can't sign in with the new password until you enable it.",
    newPassword: 'New password',
    newPasswordHint: "They'll choose their own at the next sign-in.",

    pickerPlaceholder: 'Search by code or name',
    pickerLabel: 'Search for an employee by code or name',
    pickerFailed: (reason: string) => `Couldn't load the employees. ${reason}`,
    pickerLoading: 'Loading employees…',
    pickerNoMatch: 'Nobody without a login matches this search.',
    pickerNobody:
      'Every active employee already has a login. HR has to add a new employee before you can create one.',
    chosen: (name: string, code: string) => `Chosen: ${bold(n(name))}, ${n(code)}`,
    employeeMissing: 'Choose the employee.',
    pickerMore: (shown: number, total: number) =>
      `Showing the first ${shown} of ${total} people without a login. Search to find the rest.`,
  },
};

export type Texts = typeof en;
