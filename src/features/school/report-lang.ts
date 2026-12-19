/**
 * The report card prints in the SCHOOL's language (schools.language), whatever
 * language the person viewing it uses. English text is the key; anything not
 * listed stays as it is (subject names, custom labels and remarks the school
 * typed itself are never changed).
 *
 * Keep the copies in step: staff, school, guardian and student web
 * (src/components/report-card/lang.ts), staff app (src/core/report-lang.ts)
 * and Schola app (src/features/school/report-lang.ts).
 */

export type ReportLang = 'en' | 'ar'

const AR: Record<string, string> = {
  // Header and student details
  'School Name': 'اسم المدرسة',
  'School Address': 'عنوان المدرسة',
  'N/A': 'غير متوفر',
  Tel: 'هاتف',
  Email: 'البريد الإلكتروني',
  Photo: 'صورة',
  'Student Fullname': 'الاسم الكامل للطالب',
  'Admission / Reg No': 'رقم القيد',
  'Reg No': 'رقم القيد',
  'Class / Arm': 'الفصل / الشعبة',
  Class: 'الفصل',
  Gender: 'الجنس',
  'Academic Session': 'العام الدراسي',
  Session: 'العام الدراسي',
  Term: 'الفصل الدراسي',
  Name: 'الاسم',
  Student: 'الطالب',
  'Times School Opened': 'أيام الدراسة',
  'School Opened': 'أيام الدراسة',
  Opened: 'أيام الدراسة',
  'Times Present / Absent': 'الحضور / الغياب',
  'Present / Absent': 'الحضور / الغياب',
  Present: 'الحضور',
  Absent: 'الغياب',
  Attendance: 'الحضور',
  'Total Students': 'عدد الطلاب',
  'In Class': 'عدد الطلاب',

  // Subject table
  Subject: 'المادة',
  CA: 'أعمال السنة',
  'CA Total': 'مجموع أعمال السنة',
  Total: 'المجموع',
  'Total (100)': 'المجموع (100)',
  Grade: 'التقدير',
  Grd: 'التقدير',
  Position: 'الترتيب',
  'Pos.': 'الترتيب',
  Pos: 'الترتيب',
  'Class Avg': 'متوسط الفصل',
  Avg: 'المتوسط',
  High: 'الأعلى',
  Low: 'الأدنى',
  Hi: 'الأعلى',
  Lo: 'الأدنى',
  'No subject records entered yet for this term.': 'لم تُدخل درجات أي مادة لهذا الفصل الدراسي بعد.',

  // Summary
  'Marks Obtainable': 'الدرجة الممكنة',
  'Marks Obtained': 'الدرجة المحصلة',
  Obtainable: 'الممكنة',
  Obtained: 'المحصلة',
  'Overall Average': 'المعدل العام',
  Average: 'المعدل',
  'Class Position': 'الترتيب في الفصل',
  'Overall Grade': 'التقدير العام',
  'Total Score': 'الدرجة الكلية',

  // Domains, keys, remarks, signatures
  'Behavioural Trait': 'السمة السلوكية',
  'Skill / Capability': 'المهارة / القدرة',
  'Rating (1-5)': 'التقييم (1-5)',
  'Grade Key:': 'مفتاح التقديرات:',
  'Behavioural / Skill Rating Key:': 'مفتاح تقييم السلوك / المهارات:',
  '5 - Excellent | 4 - Good | 3 - Fair / Average | 2 - Poor | 1 - Very Poor':
    '5 - ممتاز | 4 - جيد | 3 - مقبول / متوسط | 2 - ضعيف | 1 - ضعيف جدًا',
  '★★★★★ Excellent · ★★★★ Good · ★★★ Fair · ★★ Poor · ★ Very Poor':
    '★★★★★ ممتاز · ★★★★ جيد · ★★★ مقبول · ★★ ضعيف · ★ ضعيف جدًا',
  'Authorized Signature': 'التوقيع المعتمد',
  'To be announced': 'يُعلن لاحقًا',
  'Schola free plan · ': 'خطة Schola المجانية · ',
  'Created on the Schola free plan · schola.com.ng': 'أُنشئ على خطة Schola المجانية · schola.com.ng',

  // Default design labels (a school's own wording is kept)
  'Student Continuous Assessment & Examination Report Sheet': 'كشف تقرير أعمال السنة والامتحانات للطالب',
  'Form Teacher': 'مربي الفصل',
  'Principal / Headmaster': 'المدير',
  'Affective Domain (Character & Behaviour)': 'المجال الوجداني (الأخلاق والسلوك)',
  'Psychomotor Domain (Skills & Physical)': 'المجال النفسحركي (المهارات والنشاط البدني)',
  'Next Term Begins': 'بداية الفصل الدراسي القادم',
  'Teacher Remark': 'ملاحظة المعلم',

  // Default score columns
  'CA 1': 'التقييم 1',
  'CA 2': 'التقييم 2',
  'CA 3': 'التقييم 3',
  Assignment: 'الواجب',
  Exam: 'الامتحان',

  // Values the system fills in
  'First Term': 'الفصل الدراسي الأول',
  'Second Term': 'الفصل الدراسي الثاني',
  'Third Term': 'الفصل الدراسي الثالث',
  Male: 'ذكر',
  Female: 'أنثى',
  MALE: 'ذكر',
  FEMALE: 'أنثى',
  Excellent: 'ممتاز',
  'Very Good': 'جيد جدًا',
  Good: 'جيد',
  Credit: 'مقبول بتفوق',
  Pass: 'مقبول',
  Fair: 'مقبول',
  Poor: 'ضعيف',
  'Very Poor': 'ضعيف جدًا',
  Fail: 'راسب',
  Distinction: 'امتياز',
  Punctuality: 'الانضباط في المواعيد',
  Neatness: 'النظافة والترتيب',
  Politeness: 'الأدب',
  Honesty: 'الأمانة',
  'Relationship with Peers': 'العلاقة مع الزملاء',
  'Self Control': 'ضبط النفس',
  Attentiveness: 'الانتباه',
  Reliability: 'الاعتمادية',
  Handwriting: 'الخط',
  'Verbal Fluency': 'الطلاقة اللفظية',
  'Sports & Games': 'الرياضة والألعاب',
  'Crafts & Drawing': 'الحرف والرسم',
  'Musical Skills': 'المهارات الموسيقية',
  'Practical / Lab Work': 'العمل العملي / المعملي',
  'Handling Tools': 'استخدام الأدوات',
  'An outstanding performance. Consistently attentive and diligent.': 'أداء متميز. منتبه ومجتهد باستمرار.',
  'Good result. Has shown commendable effort this term.': 'نتيجة جيدة. أظهر جهدًا يستحق الثناء هذا الفصل.',
  'Fair attempt. More focus and commitment required next term.': 'محاولة مقبولة. يحتاج إلى مزيد من التركيز والالتزام في الفصل القادم.',
  'Excellent performance. Keep it up!': 'أداء ممتاز. واصل على هذا المستوى!',
  'Satisfactory performance. You can do better.': 'أداء مُرضٍ. يمكنك أن تقدم أفضل.',
  'Pass. Advised to put in extra effort.': 'ناجح. يُنصح ببذل جهد إضافي.',
  // Phone report cards (staff app and Schola app PDFs)
  'Report card': 'كشف الدرجات',
  'REPORT CARD': 'كشف الدرجات',
  'Reg. no': 'رقم القيد',
  'Class size': 'عدد الطلاب',
  Remark: 'الملاحظة',
  'Total score': 'الدرجة الكلية',
  'Form teacher': 'مربي الفصل',
  Principal: 'المدير',
  'Next term begins': 'بداية الفصل الدراسي القادم',
  'No subject results yet.': 'لا توجد نتائج مواد بعد.',
  'Conduct (affective)': 'السلوك (الوجداني)',
  'Skills (psychomotor)': 'المهارات (النفسحركية)',
  'Very poor': 'ضعيف جدًا',
  'Downloaded from the Schola app.': 'تم تنزيله من تطبيق Schola.',
}

export function reportLang(data: any, override?: string | null): ReportLang {
  const v = override || data?.school?.language
  return v === 'ar' ? 'ar' : 'en'
}

/** Text helpers for one report card. */
export function reportText(lang: ReportLang) {
  const ar = lang === 'ar'
  const L = (s: string) => (ar ? (AR[s] ?? s) : s)
  return {
    lang,
    dir: (ar ? 'rtl' : 'ltr') as 'rtl' | 'ltr',
    L,
    /** "Form Teacher's Remark" / "ملاحظة مربي الفصل". */
    remarkOf: (who: string) => (ar ? `ملاحظة ${who}` : `${who}'s Remark`),
    commentOf: (who: string) => (ar ? `تعليق ${who}` : `${who}'s Comment`),
    signatureOf: (who: string, stamp: boolean) =>
      ar ? `توقيع ${who}${stamp ? ' والختم' : ''}` : `${who}'s Signature${stamp ? ' & Stamp' : ''}`,
    /** "3rd" → "3" in Arabic (the label already says position). */
    position: (p?: string | null) => (p && ar ? p.replace(/^(\d+)(st|nd|rd|th)$/, '$1') : p),
    /** "12 of 40" */
    of: (a: unknown, b: unknown) => (ar ? `${a} من ${b}` : `${a} of ${b}`),
    days: (present: unknown, opened: unknown) => (ar ? `${present} من ${opened} يومًا` : `${present} of ${opened} days`),
    date: (d: Date) =>
      d.toLocaleDateString(ar ? 'ar-u-nu-latn' : 'en-GB', { day: 'numeric', month: 'long', year: 'numeric' }),
  }
}
