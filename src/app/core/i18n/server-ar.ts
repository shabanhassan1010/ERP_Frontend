import { inArabic as n } from './marks';

// The backend writes its messages only in English, so Arabic is made here from the exact English sentence.
// A sentence that is not in this file shows in English: when the backend changes one or adds one, change it here
// too. When the backend can answer in Arabic by itself, delete this file.
const SENTENCES: Record<string, string> = {
  // Sign-in and passwords
  "You can't sign in. Check your user name or email, and your password. After 5 wrong tries, wait 5 minutes or ask the system admin.":
    'تعذّر الدخول. راجع اسم المستخدم أو البريد وكلمة المرور. بعد 5 محاولات خاطئة، انتظر 5 دقائق أو اسأل مسؤول النظام.',
  'Your session has ended. Sign in again.': 'انتهت جلستك. سجّل الدخول مرة أخرى.',
  'Sign in first, or sign in again if your session has ended.': 'سجّل الدخول أولًا، أو مرة أخرى إذا انتهت جلستك.',
  "You don't have access to this.": 'ليس لديك صلاحية لهذا.',
  'Change your password first.': 'غيّر كلمة المرور أولًا.',
  'Too many tries. Wait a minute, then try again.': 'محاولات كثيرة. انتظر دقيقة ثم حاول مرة أخرى.',
  'There were too many wrong tries on your login. Wait 5 minutes, then try again.':
    'محاولات خاطئة كثيرة على حسابك. انتظر 5 دقائق ثم حاول مرة أخرى.',
  'Too many wrong tries. You are signed out. Wait 5 minutes, then sign in again.':
    'محاولات خاطئة كثيرة، وتم تسجيل خروجك. انتظر 5 دقائق ثم سجّل الدخول مرة أخرى.',
  'The current password is not right.': 'كلمة المرور الحالية غير صحيحة.',
  'Enter your user name or email.': 'اكتب اسم المستخدم أو البريد الإلكتروني.',
  'The user name or email is too long.': 'اسم المستخدم أو البريد أطول من المسموح.',
  'Enter your password.': 'اكتب كلمة المرور.',
  'The password is too long.': 'كلمة المرور أطول من المسموح.',
  'Enter your current password.': 'اكتب كلمة المرور الحالية.',
  'Enter a new password.': 'اكتب كلمة مرور جديدة.',
  'Enter a first password.': 'اكتب كلمة المرور الأولى.',
  'The new password must be different from the current one.': 'كلمة المرور الجديدة يجب أن تختلف عن الحالية.',
  'The two new passwords are not the same.': 'كلمتا المرور الجديدتان غير متطابقتين.',
  'This password is too common. Choose another one.': 'كلمة المرور هذه شائعة جدًا. اختر غيرها.',
  "The password can't contain the user name.": 'كلمة المرور لا يمكن أن تحتوي على اسم المستخدم.',
  "Passwords must have at least one digit ('0'-'9').": 'يجب أن تحتوي كلمة المرور على رقم واحد على الأقل.',
  "Passwords must have at least one uppercase ('A'-'Z').": 'يجب أن تحتوي كلمة المرور على حرف إنجليزي كبير على الأقل.',

  // Any request
  'Some fields are not right.': 'بعض الحقول غير صحيحة.',
  'Something went wrong. Try again, and tell the system admin if it stays.':
    'حدث خطأ. حاول مرة أخرى، وأبلغ مسؤول النظام إذا استمر.',
  'The request was refused. Try again, and tell the system admin if it stays.':
    'رُفض الطلب. حاول مرة أخرى، وأبلغ مسؤول النظام إذا استمر.',
  'The request could not be read. Check the JSON, and the values in the address.': 'تعذّرت قراءة الطلب. راجع البيانات والعنوان.',
  'The request could not be read. It may be too large.': 'تعذّرت قراءة الطلب. قد يكون حجمه كبيرًا جدًا.',
  'This address does not exist.': 'هذا العنوان غير موجود.',
  'This action is not available at this address.': 'هذا الإجراء غير متاح في هذا العنوان.',
  'The request must be JSON.': 'صيغة الطلب غير صحيحة.',

  // Fields
  'The code must be 1 to 20 English letters, digits, dashes or underscores.':
    'الكود من 1 إلى 20 من الحروف الإنجليزية أو الأرقام أو الشرطات.',
  'Enter the English name.': 'اكتب الاسم بالإنجليزية.',
  'This is not an email address.': 'هذا ليس بريدًا إلكترونيًا.',
  'Choose the company.': 'اختر الشركة.',
  'Choose the department.': 'اختر القسم.',
  'Choose the job title.': 'اختر المسمى الوظيفي.',
  'Choose the employee.': 'اختر الموظف.',
  'Choose the position: Owner, Manager, Supervisor or Employee.': 'اختر المستوى الوظيفي: مالك أو مدير أو مشرف أو موظف.',
  'Choose at least one role.': 'اختر صلاحية واحدة على الأقل.',
  'One of the roles does not exist.': 'إحدى الصلاحيات غير موجودة.',
  'The user name must be 3 to 30 letters, digits, dots, dashes or underscores.':
    'اسم المستخدم من 3 إلى 30 من الحروف الإنجليزية أو الأرقام أو النقاط أو الشرطات.',
  "The date can't be in the future.": 'التاريخ لا يمكن أن يكون في المستقبل.',
  'Enter the last working day.': 'اكتب آخر يوم عمل.',
  'Enter the day of the transfer.': 'اكتب يوم النقل.',
  'Enter the day of coming back.': 'اكتب يوم العودة.',

  // Companies, branches, departments and job titles
  'Company added.': 'تمت إضافة الشركة.',
  'Company saved.': 'تم حفظ الشركة.',
  'Company activated.': 'تم تفعيل الشركة.',
  'Company deactivated.': 'تم تعطيل الشركة.',
  'This company does not exist.': 'هذه الشركة غير موجودة.',
  'The company does not exist or is not active.': 'الشركة غير موجودة أو غير نشطة.',
  'The parent company does not exist or is not active.': 'الشركة الأم غير موجودة أو غير نشطة.',
  "A company can't be under itself, or under a company that is below it.":
    'لا يمكن أن تتبع الشركة نفسها، أو شركة تابعة لها.',
  'Branch added.': 'تمت إضافة الفرع.',
  'Branch saved.': 'تم حفظ الفرع.',
  'Branch activated.': 'تم تفعيل الفرع.',
  'Branch deactivated.': 'تم تعطيل الفرع.',
  'This branch does not exist.': 'هذا الفرع غير موجود.',
  'The branch must be an active branch of the same company.': 'يجب أن يكون الفرع نشطًا وتابعًا لنفس الشركة.',
  'Department added.': 'تمت إضافة القسم.',
  'Department saved.': 'تم حفظ القسم.',
  'Department activated.': 'تم تفعيل القسم.',
  'Department deactivated.': 'تم تعطيل القسم.',
  'This department does not exist.': 'هذا القسم غير موجود.',
  'The department does not exist or is not active.': 'القسم غير موجود أو غير نشط.',
  'Job title added.': 'تمت إضافة المسمى الوظيفي.',
  'Job title saved.': 'تم حفظ المسمى الوظيفي.',
  'Job title activated.': 'تم تفعيل المسمى الوظيفي.',
  'Job title deactivated.': 'تم تعطيل المسمى الوظيفي.',
  'This job title does not exist.': 'هذا المسمى الوظيفي غير موجود.',
  'The job title does not exist or is not active.': 'المسمى الوظيفي غير موجود أو غير نشط.',

  // Employees
  'Employee added.': 'تمت إضافة الموظف.',
  'Employee saved.': 'تم حفظ بيانات الموظف.',
  'Employee activated.': 'تم تفعيل الموظف.',
  'Employee deactivated.': 'تم تعطيل الموظف.',
  'Employee moved.': 'تم نقل الموظف.',
  'This employee works in this department already.': 'هذا الموظف يعمل في هذا القسم بالفعل.',
  'This employee has just moved to another department. Open the form again.':
    'انتقل هذا الموظف الآن إلى قسم آخر. افتح النموذج مرة أخرى.',
  'Position changed.': 'تم تغيير الوظيفة.',
  'This employee does not exist.': 'هذا الموظف غير موجود.',
  'This employee is not active.': 'هذا الموظف غير نشط.',
  'This employee is not active already.': 'هذا الموظف معطّل بالفعل.',
  'This employee is active already.': 'هذا الموظف نشط بالفعل.',
  'This company already has an owner.': 'هذه الشركة لها مالك بالفعل.',
  'Record the owner of this company first.': 'سجّل مالك هذه الشركة أولًا.',
  "This employee can't report to the chosen person. Choose from the list.":
    'الشخص المختار لا يصلح مديرًا مباشرًا لهذا الموظف. اختر من القائمة.',
  'More than one person fits. Choose who this employee reports to.':
    'يوجد أكثر من شخص مناسب. اختر المدير المباشر لهذا الموظف.',
  'The people under this employee have changed. Open the form again.':
    'تغيّر الموظفون التابعون لهذا الموظف. افتح النموذج مرة أخرى.',
  'Send an empty list when nobody has to be chosen.': 'أرسل قائمة فارغة عندما لا يوجد من تختار له.',
  'One of the choices is empty.': 'أحد الاختيارات فارغ.',
  'The same person is in the list twice.': 'نفس الشخص موجود في القائمة مرتين.',
  'The owner of a company can\'t leave from here. Open the company and choose "Change owner".':
    'لا يمكن تعطيل مالك الشركة من هنا. افتح الشركة واختر «تغيير المالك».',
  "This person was the owner of the company. Somebody else is the owner now, so they can't come back in this position.":
    'كان هذا الشخص مالك الشركة. للشركة مالك آخر الآن، لذلك لا يمكن أن يعود إلى هذه الوظيفة.',
  "The owner of a company can't be changed here.": 'لا يمكن تغيير مالك الشركة من هنا.',
  "You can't deactivate yourself. Somebody else in HR does it.":
    'لا يمكنك تعطيل نفسك. يفعل ذلك شخص آخر في الموارد البشرية.',
  'The department of this employee is not active. Activate it first.': 'قسم هذا الموظف غير نشط. فعّله أولًا.',
  'The job title of this employee is not active. Activate it first.': 'المسمى الوظيفي لهذا الموظف غير نشط. فعّله أولًا.',

  // Logins
  'Login created.': 'تم إنشاء الحساب.',
  'Login linked to the employee.': 'تم ربط الحساب بالموظف.',
  'Login disabled.': 'تم إيقاف الحساب.',
  'Login enabled.': 'تم تشغيل الحساب.',
  'Roles saved.': 'تم حفظ الصلاحيات.',
  'Password reset. The person must change it at the next sign-in.':
    'تمت إعادة تعيين كلمة المرور. يجب تغييرها عند الدخول القادم.',
  'This login does not exist.': 'هذا الحساب غير موجود.',
  'This login already belongs to an employee.': 'هذا الحساب مرتبط بموظف بالفعل.',
  'The employee does not exist or is not active.': 'الموظف غير موجود أو غير نشط.',
  'This employee already has a login.': 'هذا الموظف له حساب بالفعل.',
  'Somebody has just made a login for this employee. Check the list.': 'أنشأ شخص آخر حسابًا لهذا الموظف الآن. راجع القائمة.',
  'Somebody already has this user name.': 'اسم المستخدم هذا مستخدم بالفعل.',
  'Somebody already has this email.': 'هذا البريد مستخدم بالفعل.',
  'This is the last system admin. Give the role to somebody else first.':
    'هذا آخر مسؤول نظام. أعطِ الصلاحية لشخص آخر أولًا.',
  'This person is an employee, so the role Employee must stay.': 'هذا الشخص موظف، لذلك يجب أن تبقى صلاحية الموظف.',
  'This login has no employee. Link it to an employee first, and the role Employee comes by itself.':
    'هذا الحساب غير مرتبط بموظف. اربطه بموظف أولًا، وستُضاف صلاحية الموظف تلقائيًا.',
  'To change your own password, use Change password.': 'لتغيير كلمة مرورك أنت، استخدم «تغيير كلمة المرور».',
  "You can't disable your own login.": 'لا يمكنك إيقاف حسابك أنت.',
  'This employee is not active any more, so the login stays disabled.': 'لم يعد هذا الموظف نشطًا، لذلك يظل الحساب موقوفًا.',

  // An edit of a row that somebody else has just saved
  'Somebody else has changed this since you opened it. Open it again, then make your change.':
    'عدّل شخص آخر هذه البيانات بعد أن فتحتها. افتحها مرة أخرى ثم أجرِ تعديلك.',

  // Teams
  'The version of the team is missing. Open the team again.': 'نسخة الفريق غير موجودة. افتح الفريق مرة أخرى.',
  'Team added.': 'تمت إضافة الفريق.',
  'Members added.': 'تمت إضافة الأعضاء.',
  'Key Person saved.': 'تم حفظ مسؤول الفريق.',
  'Team activated.': 'تم تفعيل الفريق.',
  'Team saved.': 'تم حفظ الفريق.',
  'Member removed.': 'تم إخراج العضو من الفريق.',
  'Team deactivated.': 'تم إغلاق الفريق.',
  'Enter the reason.': 'اكتب السبب.',
  'This person is not in the team any more. Open the team again.': 'لم يعد هذا الشخص في الفريق. افتح الفريق مرة أخرى.',
  'This person is the Key Person of the team. Choose another Key Person first.':
    'هذا الشخص هو مسؤول الفريق. اختر مسؤولًا آخر أولًا.',
  'This team is not active. Open the team again.': 'هذا الفريق غير نشط. افتح صفحة الفريق مرة أخرى.',
  'This team does not exist.': 'هذا الفريق غير موجود.',
  'Enter the name.': 'اكتب الاسم.',
  'Choose at least one person.': 'اختر شخصًا واحدًا على الأقل.',
  'Add at most 100 people at a time.': 'أضف 100 شخص على الأكثر في المرة الواحدة.',
  'Choose the Key Person.': 'اختر مسؤول الفريق.',
  'Choose the Key Person first. They get the tickets of the team and give them out.':
    'اختر مسؤول الفريق أولًا. تصل إليه تذاكر الفريق ويوزعها.',
  'The Key Person must be a member of the team. Add this person first.':
    'يجب أن يكون مسؤول الفريق عضوًا فيه. أضف هذا الشخص أولًا.',
  'One of these people is in the team already. Open the team again.': 'أحد هؤلاء موجود في الفريق بالفعل. افتح الفريق مرة أخرى.',
  "A member must be an active employee or supervisor of the same department. The manager can't be in a team.":
    'يجب أن يكون العضو موظفًا أو مشرفًا نشطًا في نفس القسم. لا يمكن أن يكون المدير في فريق.',
  'You are not in a team.': 'لست عضوًا في أي فريق.',
  'Only the manager and the supervisors of the department can change its teams.': 'مدير القسم ومشرفوه فقط يعدّلون فرقه.',
  'Only the manager and the supervisors of a department can make a team.': 'مدير القسم ومشرفوه فقط ينشئون فريقًا.',

  // Work domains: the departments that offer a service
  'Department added. It is closed until its setup is complete.': 'تمت إضافة القسم. يظل مغلقًا حتى يكتمل إعداده.',
  'Settings saved.': 'تم حفظ الإعدادات.',
  'Role given.': 'تم إسناد الدور.',
  'Role ended.': 'تم إنهاء الدور.',
  'The department and its company must be active.': 'يجب أن يكون القسم وشركته نشطين.',
  'This department is in the list already.': 'هذا القسم موجود في القائمة بالفعل.',
  'This department does not exist here.': 'هذا القسم غير موجود هنا.',
  'The code must be 2 to 10 English letters or digits.': 'يجب أن يكون الكود من 2 إلى 10 من الحروف الإنجليزية أو الأرقام.',
  'Turn on at least one of tickets, tasks and projects.': 'شغّل واحدًا على الأقل من التذاكر والمهام والمشروعات.',
  'Choose the person.': 'اختر الشخص.',
  'Choose the role.': 'اختر الدور.',
  'Choose an active employee of the same department.': 'اختر موظفًا نشطًا من نفس القسم.',
  'This person has this role already.': 'هذا الشخص لديه هذا الدور بالفعل.',
  'This person does not have this role any more. Open the department again.': 'لم يعد لهذا الشخص هذا الدور. افتح القسم مرة أخرى.',
  'An open department needs a setup admin. Name another one first.': 'القسم المفتوح يحتاج إلى مسؤول إعداد. اختر مسؤولًا آخر أولًا.',
  'Only the system admin, and the manager and setup admin of a department, can see this.':
    'هذا متاح فقط لمسؤول النظام، ولمدير القسم ومسؤول إعداده.',
  'Only the manager of the department and the system admin can name these people.': 'مدير القسم ومسؤول النظام فقط يسندان هذه الأدوار.',

  // The bell
  'This notification does not exist.': 'هذا الإشعار غير موجود.',
  'New employee needs a login': 'موظف جديد يحتاج إلى حساب',
  'An employee came back and needs a login': 'عاد موظف ويحتاج إلى حساب',
  'An employee came back': 'عاد موظف إلى العمل',
  'Your login is ready. Messages for you appear here.': 'حسابك جاهز. ستظهر رسائلك هنا.',
  'Your job title has changed': 'تغيّر مسمّاك الوظيفي',
  'You work in another department now': 'أصبحت تعمل في قسم آخر',
  'Somebody new reports to you': 'موظف جديد أصبح تابعًا لك',
  'You have a new manager': 'أصبح لك مدير جديد',
  'You joined a team': 'انضممت إلى فريق',
  'You get the tickets of the team and give them out.': 'تصل إليك تذاكر الفريق وتوزعها.',
  'You still work in the same department.': 'ما زلت تعمل في نفس القسم.',
  'You are not in it any more. You still work in the same department.': 'لم تعد عضوًا فيه. ما زلت تعمل في نفس القسم.',
  'You stay in the team as a member.': 'تبقى عضوًا في الفريق.',
  'You set up its statuses, priorities and categories.': 'تجهّز حالاته وأولوياته وتصنيفاته.',
  'You send the tickets without a team to the right team.': 'ترسل التذاكر التي بلا فريق إلى الفريق المناسب.',
  'You can read its tickets and reports.': 'يمكنك قراءة تذاكره وتقاريره.',
  'Your work in the department stays the same.': 'عملك في القسم يبقى كما هو.',
};

const POSITIONS: Record<string, string> = { Owner: 'مالك', Manager: 'مدير', Supervisor: 'مشرف', Employee: 'موظف' };
const SERVICE_ROLES: Record<string, string> = { 'the setup admin': 'مسؤول الإعداد', triage: 'موزّع التذاكر', 'a viewer': 'مُطّلعًا' };
const USES: Record<string, string> = {
  'companies under it': 'شركات تابعة',
  branches: 'فروع',
  departments: 'أقسام',
  employees: 'موظفون',
  teams: 'فرق',
  'work domains': 'مجالات عمل',
};

// "branches: 2, employees: 5" → "فروع: 2، موظفون: 5"
const uses = (list: string): string =>
  list.replace(/([a-z ]+): (\d+)/g, (_, what: string, count) => `${USES[what.trim()] ?? what.trim()}: ${count}`).replaceAll(',', '، ');

// Sentences with a name, a code or a number in them.
const PATTERNS: [RegExp, (...parts: string[]) => string][] = [
  [/^Another company has the code (.+)\.$/, (code) => `توجد شركة أخرى بالكود ${n(code)}.`],
  [/^This company already has a department with the code (.+)\.$/, (code) => `يوجد في هذه الشركة قسم بالكود ${n(code)}.`],
  [/^This company already has a branch with the name (.+)\.$/, (name) => `يوجد في هذه الشركة فرع باسم ${n(name)}.`],
  [/^There is already a job title with the name (.+)\.$/, (name) => `يوجد مسمى وظيفي باسم ${n(name)}.`],
  [/^This company can't be deactivated\. It still has active (.+)\.$/, (list) => `لا يمكن تعطيل هذه الشركة. ما زال النشط فيها: ${uses(list)}.`],
  [/^This department can't be deactivated\. It still has active (.+)\.$/, (list) => `لا يمكن تعطيل هذا القسم. ما زال النشط فيه: ${uses(list)}.`],
  [/^This branch can't be deactivated\. It still has active (.+)\.$/, (list) => `لا يمكن تعطيل هذا الفرع. ما زال النشط فيه: ${uses(list)}.`],
  [/^The position can't change, because employees have this job title: (\d+)\. Add a new job title instead\.$/, (count) => `لا يمكن تغيير المستوى الوظيفي، لأن عدد الموظفين بهذا المسمى: ${count}. أضف مسمى جديدًا بدلًا منه.`],
  [/^This job title can't be deactivated\. Active employees have it: (\d+)\.$/, (count) => `لا يمكن تعطيل هذا المسمى. عدد الموظفين النشطين به: ${count}.`],
  [/^This job title is for the position (\w+)\. The employee is (\w+), so use Change position\.$/, (title, now) => `هذا المسمى لمستوى «${POSITIONS[title] ?? title}»، ومستوى الموظف «${POSITIONS[now] ?? now}»، لذلك استخدم «تغيير الوظيفة».`],
  [/^This job title is also for the position (\w+)\. Change it with Edit\.$/, (position) => `هذا المسمى أيضًا لمستوى «${POSITIONS[position] ?? position}». غيّره من «تعديل».`],
  [/^The department still has a manager: (.+)\. The place must be free first\.$/, (name) => `ما زال للقسم مدير: ${n(name)}. يجب أن يخلو المكان أولًا.`],
  [/^Choose who (.+) reports to\.$/, (name) => `اختر المدير المباشر لـ ${n(name)}.`],
  [/^The last working day can't be before the first one: (.+)\.$/, (day) => `آخر يوم عمل لا يمكن أن يكون قبل أول يوم: ${n(day)}.`],
  [/^The day of the transfer can't be before (.+), the day this employee started in the current department\.$/, (day) => `يوم النقل لا يمكن أن يكون قبل ${n(day)}، وهو يوم بدء الموظف في القسم الحالي.`],
  [/^The day of coming back can't be before the last working day: (.+)\.$/, (day) => `يوم العودة لا يمكن أن يكون قبل آخر يوم عمل: ${n(day)}.`],
  [/^Passwords can't be longer than (\d+) characters\.$/, (max) => `كلمة المرور لا يمكن أن تزيد على ${max} حرف.`],
  [/^Passwords must be at least (\d+) characters\.$/, (min) => `كلمة المرور لا يمكن أن تقل عن ${min} أحرف.`],
  [/^New employee in (.+)$/, (department) => `موظف جديد في ${n(department)}`],
  [/^Welcome, (.+)$/, (name) => `مرحبًا ${n(name)}`],
  [/^You are now (.+), and you report to (.+)\.$/, (title, manager) => `أصبحت وظيفتك ${n(title)}، ومديرك المباشر ${n(manager)}.`],
  [/^(.+)\. Your new code is (.+), and you report to (.+)\.$/, (place, code, manager) => `${n(place)}. كودك الجديد ${n(code)}، ومديرك المباشر ${n(manager)}.`],
  [/^You are the owner of (.+) now$/, (company) => `أصبحت مالك ${n(company)}`],
  [/^Your code is (.+)\. The dashboard shows the whole company\.$/, (code) => `كودك ${n(code)}. لوحة المتابعة تعرض الشركة كلها.`],
  [/^You report to (.+) now\.$/, (manager) => `مديرك المباشر الآن ${n(manager)}.`],
  [/^(.+)\. The login is still disabled\.$/, (who) => `${n(who)}. ما زال الحساب موقوفًا.`],
  [/^This department already has an active team with the name (.+)\.$/, (name) => `يوجد في هذا القسم فريق نشط باسم ${n(name)}.`],
  [/^You are the Key Person of (.+)$/, (team) => `أصبحت مسؤول فريق ${n(team)}`],
  [/^You are not the Key Person of (.+) any more$/, (team) => `لم تعد مسؤول فريق ${n(team)}`],
  [/^You are not in (.+) any more$/, (team) => `لم تعد عضوًا في فريق ${n(team)}`],
  [/^The team (.+) was closed$/, (team) => `أُغلق فريق ${n(team)}`],
  [/^(.+) has no Key Person$/, (team) => `فريق ${n(team)} بلا مسؤول`],
  [/^(.+) is not in the team any more\. Choose another Key Person\.$/, (name) => `لم يعد ${n(name)} في الفريق. اختر مسؤولًا آخر.`],
  [/^The code (.+) is used by another department\. Choose another one: it is the start of every ticket number\.$/, (code) => `الكود ${n(code)} مستخدم لقسم آخر. اختر كودًا آخر، لأن رقم كل تذكرة يبدأ به.`],
  [/^The code (.+) does not fit in a ticket number\. Type one of 2 to 10 English letters or digits\.$/, (code) => `الكود ${n(code)} لا يصلح لرقم التذكرة. اكتب كودًا من 2 إلى 10 من الحروف الإنجليزية أو الأرقام.`],
  [/^You are (the setup admin|triage|a viewer) of (.+)$/, (role, domain) => `أصبحت ${SERVICE_ROLES[role]} في ${n(domain)}`],
  [/^You are not (the setup admin|triage|a viewer) of (.+) any more$/, (role, domain) => `لم تعد ${SERVICE_ROLES[role]} في ${n(domain)}`],
  [/^(.+) has no setup admin$/, (domain) => `${n(domain)} بلا مسؤول إعداد`],
  [/^(.+) does not work in the department any more\. Name another one\.$/, (name) => `لم يعد ${n(name)} يعمل في القسم. اختر مسؤولًا آخر.`],
];

export function toArabic(message: string): string {
  const sentence = SENTENCES[message];
  if (sentence) return sentence;

  for (const [pattern, translate] of PATTERNS) {
    const match = pattern.exec(message);
    if (match) return translate(...match.slice(1));
  }
  return n(message); // still English, and its full stop stays at the right side of the sentence
}
