// The Word files: the incident report, the asset inventory, the risk register, the security annex and the test scope.
import { docx, writer } from './docx.js';

export const FORMS = ['incident', 'assets', 'risks', 'supplier', 'pentest'];
export const formName = (kind, lang) => `bh-baseline-${kind}-${lang}.docx`;

const T = {
  incident: {
    ar: { title: 'تقرير حادث أمن سيبراني', foot: 'نموذج مبني على الضابط 4.2.8، وليس نموذجا صادرا عن المركز الوطني للأمن السيبراني', facts: ['الجهة', 'وقت إعداد التقرير', 'أعده'],
      level: { low: 'منخفض', medium: 'متوسط', high: 'عال' }, cols: ['العنصر', 'التفاصيل'],
      body: [['title', 'عنوان الحادث'], ['level', 'التصنيف'], ['occurred', 'وقت وقوعه'], ['detected', 'وقت اكتشافه'], ['duration', 'مدة الهجوم'], ['resources', 'الأنظمة والموارد المتأثرة'], ['technical', 'التفاصيل التقنية'], ['cause', 'السبب الجذري'], ['iocs', 'مؤشرات الاختراق'], ['actions', 'الإجراءات التصحيحية المنفذة والمخطط لها'], ['impact', 'الأثر، من فقد بيانات أو تعطل خدمات أو تعديل غير مصرح به أو تسرب، وعدد العملاء المتأثرين'], ['cost', 'الكلفة التقديرية للحادث'], ['fix', 'كلفة الإجراءات التصحيحية']],
      tell: 'الإبلاغ (الضابط 4.2.5)', tellcols: ['الجهة المبلغة', 'هل أبلغت؟', 'الوقت والوسيلة'], who: ['المركز الوطني للأمن السيبراني', 'منظم القطاع'], yes: 'نعم', sign: 'اطلاع الإدارة', by: ['الاسم والصفة', 'التوقيع', 'التاريخ'] },
    en: { title: 'Cybersecurity incident report', foot: 'A form based on control 4.2.8. It is not a form of the National Cyber Security Center', facts: ['Entity', 'Report prepared at', 'Prepared by'],
      level: { low: 'Low', medium: 'Medium', high: 'High' }, cols: ['Item', 'Details'],
      body: [['title', 'Title of the incident'], ['level', 'Classification'], ['occurred', 'When it occurred'], ['detected', 'When it was detected'], ['duration', 'How long the attack lasted'], ['resources', 'Systems and resources involved'], ['technical', 'Technical details'], ['cause', 'Root cause'], ['iocs', 'Indicators of compromise'], ['actions', 'Corrective activities, done and planned'], ['impact', 'Impact: loss of data, disrupted services, unauthorised changes or leakage, and customers affected'], ['cost', 'Estimated cost of the incident'], ['fix', 'Estimated cost of corrective actions']],
      tell: 'Notification (control 4.2.5)', tellcols: ['Who is informed', 'Informed?', 'Time and channel'], who: ['National Cyber Security Center', 'Sector regulator'], yes: 'Yes', sign: 'Seen by management', by: ['Name and position', 'Signature', 'Date'] },
  },
  assets: {
    ar: { title: 'سجل الأصول', foot: 'نموذج مبني على الضابط 3.1.1، وليس نموذجا صادرا عن المركز الوطني للأمن السيبراني', lead: 'سطر لكل أصل، وتصنف المعلومات وفق القانون 16 لسنة 2014 بشأن حماية معلومات ووثائق الدولة حيث ينطبق، وإلا فوفق معيار دولي تختاره الجهة.', facts: ['الجهة', 'تاريخ آخر مراجعة', 'المراجعة القادمة'], cols: ['الرقم', 'الاسم أو الوصف', 'الوظيفة', 'التصنيف', 'المالك', 'الأمين', 'المكان', 'الترخيص'] },
    en: { title: 'Asset inventory', foot: 'A form based on control 3.1.1. It is not a form of the National Cyber Security Center', lead: 'One line for each asset. Information is classified under Law 16 of 2014 on protecting state information and documents where it applies, and otherwise by an international standard the entity chooses.', facts: ['Entity', 'Last reviewed', 'Next review'], cols: ['ID', 'Name or description', 'Function', 'Classification', 'Owner', 'Custodian', 'Location', 'Licence'] },
  },
  risks: {
    ar: { title: 'سجل المخاطر', foot: 'نموذج مبني على الضوابط من 1.3.2 إلى 1.3.4، وليس نموذجا صادرا عن المركز الوطني للأمن السيبراني', lead: 'المعالجة واحدة من أربع، هي التخفيف أو النقل أو التجنب أو القبول، وتراجع الإدارة العليا النتائج وتعتمدها، ويعاد التقييم عند تغير المنتجات أو الخدمات أو الهيكل أو المتطلبات النظامية.', facts: ['الجهة', 'اعتماد الإدارة العليا', 'تاريخ المراجعة القادمة'], cols: ['الأصل', 'سيناريو الخطر', 'المالك', 'الاحتمال', 'الأثر', 'الضوابط القائمة', 'المعالجة', 'الموعد'] },
    en: { title: 'Risk register', foot: 'A form based on controls 1.3.2 to 1.3.4. It is not a form of the National Cyber Security Center', lead: 'Treatment is one of four: mitigate, transfer, avoid or accept. Top management reviews and approves the results. Assess again when products, services, structure or regulatory requirements change.', facts: ['Entity', 'Approved by top management', 'Next review'], cols: ['Asset', 'Risk scenario', 'Owner', 'Likelihood', 'Impact', 'Existing controls', 'Treatment', 'Due'] },
  },
  supplier: {
    ar: { title: 'ملحق متطلبات الأمن السيبراني', foot: 'مسودة للمراجعة القانونية قبل إرفاقها بالعقد', lead: 'يلحق بالاتفاق بين @ وبين [اسم الطرف الخارجي]، وتسري بنوده طوال مدة الاتفاق.',
      parts: [['النطاق', '5.1.1', 'يصل الطرف الخارجي إلى المعلومات والأنظمة المبينة في الجدول أدناه فقط.'], ['السرية وخصوصية البيانات', '5.1.1', 'يوقع الطرف الخارجي اتفاق عدم إفصاح يشمل خصوصية البيانات قبل أن يبدأ العمل.'], ['استخدام المعلومات', '5.1.1', 'لا يستخدم الطرف الخارجي المعلومات لغير غرض الاتفاق، ولا يشاركها أو يحولها دون موافقة مسبقة من الجهة.'], ['الحسابات ذات الصلاحيات العالية', '5.1.1', 'يستخدمها الطرف الخارجي ضمن نطاق الاتفاق فقط، ولا يستخدم حساب الجذر أبدا.'], ['التغييرات', '5.1.2', 'يخطر الطرف الخارجي الجهة بأي تغيير كبير قبل تنفيذه، مثل نظام أو تطبيق أو إجراء جديد، لتقيم مخاطره وأثره في خصوصية البيانات.'], ['المراقبة والتدقيق', '5.1.3', 'للجهة أن تراقب الخدمات والمخرجات وتدقق فيها وتراجعها، ويتعاون الطرف الخارجي معها في ذلك.'], ['الحوادث', '4.2.3، 4.2.5', 'يبلغ الطرف الخارجي الجهة عن أي حادث مشتبه به فور علمه به على [نقطة التواصل]، لتتمكن الجهة من إبلاغ المركز الوطني للأمن السيبراني ومنظم القطاع.'], ['انتهاء الاتفاق', '3.1.5، 3.2.5', 'تلغى حسابات الطرف الخارجي عند انتهاء الاتفاق، ويعيد المعلومات أو يتلفها بأمان ويقدم ما يثبت ذلك.']],
      scope: 'المعلومات والأنظمة المسموح بها', cols: ['المعلومة أو النظام', 'نوع الوصول', 'المدة'], refs: 'ضوابط كل بند، للمراجعة الداخلية', refcols: ['البند', 'الضابط'], sign: 'التوقيع', by: ['عن الجهة', 'عن الطرف الخارجي', 'التاريخ'] },
    en: { title: 'Cybersecurity requirements annex', foot: 'A draft for legal review before it is attached to a contract', lead: 'Attached to the agreement between @ and [name of the third party]. Its terms run for as long as the agreement does.',
      parts: [['Scope', '5.1.1', 'The third party has access only to the information and systems in the table below.'], ['Confidentiality and data privacy', '5.1.1', 'The third party signs a non-disclosure agreement that covers data privacy before work starts.'], ['Use of information', '5.1.1', 'The third party does not use the information for any purpose outside the agreement, and does not share or forward it without prior approval from the entity.'], ['Privileged accounts', '5.1.1', 'The third party uses them only within the scope of the agreement, and never uses root accounts.'], ['Changes', '5.1.2', 'The third party tells the entity about any major change before making it, such as a new system, application or procedure, so that its risk and its effect on data privacy can be assessed.'], ['Monitoring and audit', '5.1.3', 'The entity may monitor, audit and review the services and deliverables, and the third party cooperates.'], ['Incidents', '4.2.3, 4.2.5', 'The third party reports any suspected incident to the entity as soon as it learns of it, at [point of contact], so that the entity can inform the National Cyber Security Center and the sector regulator.'], ['End of the agreement', '3.1.5, 3.2.5', 'The accounts of the third party are removed when the agreement ends. It returns the information or destroys it securely, and gives proof.']],
      scope: 'Information and systems allowed', cols: ['Information or system', 'Type of access', 'Period'], refs: 'Controls behind each term, for internal review', refcols: ['Term', 'Control'], sign: 'Signature', by: ['For the entity', 'For the third party', 'Date'] },
  },
  pentest: {
    ar: { title: 'اعتماد نطاق اختبار الاختراق', foot: 'نموذج مبني على الضابط 3.3.4، وليس نموذجا صادرا عن المركز الوطني للأمن السيبراني', lead: 'يجرى الاختبار سنويا بعد تقييم الثغرات، ولا يبدأ قبل اعتماد الإدارة العليا لنطاقه.', cols: ['المعلومة', 'تعبأ هنا'],
      body: [['الجهة', '@'], ['من ينفذ الاختبار', ''], ['النوع', '☐ خارجي  ☐ داخلي'], ['التنفيذ', '☐ يدوي  ☐ آلي'], ['الأنظمة المشمولة', ''], ['المواقع', ''], ['الأساليب', ''], ['الأدوات', ''], ['المستثنى من الاختبار', ''], ['بداية الاختبار ونهايته', ''], ['من يتواصل معه الفريق إذا تأثرت خدمة', ''], ['تاريخ آخر تقييم للثغرات', '']], after: 'بعد الاختبار ترتب نقاط الضعف بحسب أولويتها وتوضع خطة لمعالجتها، بحسب الضابط 3.3.5.', sign: 'اعتماد الإدارة العليا', by: ['الاسم والصفة', 'التوقيع', 'التاريخ'] },
    en: { title: 'Penetration test scope approval', foot: 'A form based on control 3.3.4. It is not a form of the National Cyber Security Center', lead: 'The test is performed annually, after the vulnerability assessment. It does not start before senior management approves its scope.', cols: ['Information', 'Fill in'],
      body: [['Entity', '@'], ['Who carries out the test', ''], ['Type', '☐ External  ☐ Internal'], ['Method', '☐ Manual  ☐ Automatic'], ['Systems covered', ''], ['Locations', ''], ['Techniques', ''], ['Tools', ''], ['Left out of the test', ''], ['Start and end', ''], ['Whom the team calls if a service is affected', ''], ['Last vulnerability assessment', '']], after: 'After the test the weaknesses are ranked and a plan is made to treat them, under control 3.3.5.', sign: 'Senior management approval', by: ['Name and position', 'Signature', 'Date'] },
  },
};
export const texts = T;

// a: the assessment. w.occurred, w.detected and w.now are times already put into words.
export function form(kind, a, lang, w = {}) {
  const g = T[kind][lang]; const rtl = lang === 'ar'; const { p, table } = writer(rtl); const b = a.incident || {}; const name = a.entity.name || '';
  const wide = kind === 'assets' || kind === 'risks';
  let body = p(g.title, { style: 'Title' });
  const signed = () => p(g.sign, { style: 'Heading1' }) + table([g.by, ['', '', '']], [3600, 3100, 2800]);
  if (kind === 'incident') {
    const val = (k) => (k === 'level' ? g.level[b.level] || '' : k === 'occurred' || k === 'detected' ? w[k] || '' : b[k] || '');
    body += table(g.facts.map((f, i) => [f, [name, w.now, ''][i] || '']), [3400, 6100], false) + table([g.cols, ...g.body.map(([k, label]) => [label, val(k)])], [3400, 6100])
      + p(g.tell, { style: 'Heading1' }) + table([g.tellcols, ...g.who.map((x, i) => [x, b.told?.[['ncsc', 'sector'][i]] ? g.yes : '', ''])], [4200, 1800, 3500]) + signed();
  } else if (wide) {
    const widths = kind === 'assets' ? [1100, 2800, 1900, 1900, 1700, 1700, 1700, 1700] : [1900, 2900, 1500, 1500, 1200, 2500, 1600, 1400];
    body += p(g.lead) + table(g.facts.map((f, i) => [f, i ? '' : name]), [3400, 6100], false) + table([g.cols, ...Array.from({ length: 12 }, () => g.cols.map(() => ''))], widths);
  } else if (kind === 'supplier') {
    body += p(g.lead.replace('@', name || (rtl ? '[اسم الجهة]' : '[name of the entity]'))) + g.parts.map(([h, , text], i) => p(`${i + 1}. ${h}`, { style: 'Heading1' }) + p(text)).join('')
      + p(g.scope, { style: 'Heading1' }) + table([g.cols, ...Array.from({ length: 4 }, () => ['', '', ''])], [4700, 2600, 2200]) + signed()
      + p(g.refs, { style: 'Heading1' }) + table([g.refcols, ...g.parts.map(([h, ref]) => [h, ref])], [6300, 3200]);
  } else body += p(g.lead) + table([g.cols, ...g.body.map(([x, y]) => [x, y === '@' ? name : y])], [3800, 5700]) + p(g.after) + signed();
  return docx(body, { rtl, title: g.title, footer: g.foot, wide });
}
