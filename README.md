# <img src="docs/mark.svg" width="36" height="36" alt="" align="center"> Bahrain Baseline Cybersecurity Controls

![A short film of the tool: an invented entity assesses its controls, the sieve fills with pearls, then it works out its due dates and writes an incident report](docs/about/flow-en.gif)

Assess your entity control by control, keep the dates of what repeats, and write the incident report the way the document asks for it.

**[Open it](https://siteq8.github.io/Bahrain-Baseline-Controls/)** | [How it works](https://siteq8.github.io/Bahrain-Baseline-Controls/about/en/) | [بالعربية](#بالعربية)

The controls come from the National Cyber Security Center of the Kingdom of Bahrain, in document NCSC-CP-D22-0001 of 2022. They are mandatory for public and private entities in the critical sectors of the critical national infrastructure, and the document encourages every other entity to follow them. It is published in English, and this toolkit has it in Arabic and English.

## What it asks for

| Domain | Covers | Controls |
| --- | --- | --- |
| 1 | Cybersecurity governance | 20 |
| 2 | Training and awareness | 6 |
| 3 | Cybersecurity defense | 25 |
| 4 | Log management and incidents | 13 |
| 5 | Third parties and cloud | 7 |
| 6 | OT and IoT | 6 |
| 7 | Internal and external audit | 4 |

That is 81 controls. The tool leaves out the controls of what you do not have: cloud services, OT or IoT, social media accounts and software development. This is our reading, as the document lists no exemptions.

## What repeats

| Control | What | How often |
| --- | --- | --- |
| 3.3.1 | Vulnerability assessment | Every 3 months at least |
| 3.3.4 | Penetration testing | Every year |
| 7.2 | Review of the internal audit plan | Every year at least |
| 7.3 | Internal audit | Every year at least |

Nine more controls repeat with no interval in the document, such as reviews of policies and risks. The tool suggests a year for those, and you can change it.

The document gives no final date for compliance and no fine. For an incident classified medium or high, control 4.2.5 asks you to inform the Center and your sector regulator, and sets no number of hours.

## What it does

1. **Shows the document as a pearl sieve.** Each hole is a control and holds a pearl once you meet it.
2. **Assesses.** Mark each control as met, partly met, not met or not applicable, with an owner and where the evidence is. Each has its page in the document.
3. **Works out the dates.** Enter when each task was last done to get the next one, and add them to your calendar.
4. **Writes the incident report.** A Word file with the items control 4.2.8 asks for.
5. **Gives you the forms.** Word files in Arabic and English: an asset inventory, a risk register, a supplier annex and a penetration test scope.
6. **Reports.** Print the report, download the register for Excel, or save the assessment as a file.

The score counts a met control as 1 and a partly met one as half. What you have not assessed counts as not met, and what does not apply is left out.

Everything stays in the browser. There is no account and no tracking.

## Command line

Needs Node 18 or later and installs nothing else.

```
npx github:SiteQ8/Bahrain-Baseline-Controls due assessment.json --out dates.ics
```

| Command | What it does |
| --- | --- |
| `scope` | How many controls you assess |
| `list` | The controls |
| `show 3.3` | A domain, subdomain or control, with suggested evidence |
| `init assessment.json --name "..."` | A new assessment file |
| `report assessment.json` | The result and what falls short |
| `due assessment.json --out dates.ics` | What repeats and when it is next due, or a calendar file of it |
| `form assets assessment.json` | A Word file: `incident`, `assets`, `risks`, `supplier` or `pentest` |
| `serve` | The tool on your own computer |

Add `--no-cloud`, `--no-ot`, `--no-social` or `--no-dev` for what you do not have, and `--ar` for Arabic. The page and the command line read the same file.

## MCP server

Read-only, and it answers from the bundled data without opening a connection.

```json
{
  "mcpServers": {
    "bahrain-baseline-controls": { "command": "npx", "args": ["-y", "github:SiteQ8/Bahrain-Baseline-Controls", "mcp"] }
  }
}
```

| Tool | What it returns |
| --- | --- |
| `bhbc_scope` | The controls an entity assesses |
| `bhbc_control` | A domain, subdomain or control in full |
| `bhbc_search` | Controls that match words in Arabic or English |
| `bhbc_due` | What repeats and when it is next due |
| `bhbc_report` | Score and open work of a saved assessment |

## Source

[Baseline Cyber Security Controls](https://www.ncsc.gov.bh/assets/images/baseline_cybersecurity_controls_v1_80828fdb7d.pdf), National Cyber Security Center, Kingdom of Bahrain, NCSC-CP-D22-0001, 2022, in English. The controls, their numbers and pages follow it.

The wording of the controls and their Arabic translation are our summary, and the evidence and the forms are our suggestion. The Center's document is the reference. See [NOTICE.md](NOTICE.md).

### Decision No. 36 of 2026

On 19 August 2026 the Center issued [Decision No. 36 of 2026](https://www.ncsc.gov.bh/static_assets/documents/decision-36-2026.pdf), in force from that day. It adopts Cyber Security Standards for Critical Sectors, a national programme to measure cybersecurity maturity and a yearly cybersecurity risk assessment. The standards are not published. The Center sends them through secure channels to the entities they bind, so this tool does not cover them. The decision neither mentions the 2022 controls nor repeals them by name. If your entity is in a critical sector, ask the Center what applies to it.

## Change it

The data is in `data/controls.json` and the page text in `data/ui.json`. After a change:

```
npm run build
npm test
```

## In my textbook

Bahrain's National Cyber Security Center and its place among the national centers of the Arabian Gulf are in the governance chapter of [Cybersecurity in the Gulf](https://cyberingulf.3li.info/).

---

<div dir="rtl">

## بالعربية

![عرض قصير للأداة، تقيم جهة مفترضة ضوابطها فيمتلئ الغربال باللؤلؤ، ثم تحسب المواعيد وتكتب تقرير حادث](docs/about/flow.gif)

قيم جهتك ضابطا ضابطا، واعرف موعد كل عمل يتكرر، واكتب تقرير الحادث كما تطلبه الوثيقة.

**[افتح الأداة](https://siteq8.github.io/Bahrain-Baseline-Controls/)** | [شرح الأداة](https://siteq8.github.io/Bahrain-Baseline-Controls/about/)

أصدر المركز الوطني للأمن السيبراني في مملكة البحرين هذه الضوابط في الوثيقة NCSC-CP-D22-0001 لسنة 2022، وهي إلزامية للجهات العامة والخاصة في القطاعات الحيوية ضمن البنية التحتية الوطنية الحيوية، وتشجع الوثيقة بقية الجهات على اتباعها، وهي منشورة بالإنجليزية وتجدها هنا باللغتين.

### ما تطلبه

| المجال | موضوعه | عدد الضوابط |
| --- | --- | --- |
| 1 | حوكمة الأمن السيبراني | 20 |
| 2 | التدريب والتوعية | 6 |
| 3 | الدفاع السيبراني | 25 |
| 4 | إدارة السجلات والحوادث | 13 |
| 5 | الأطراف الخارجية والحوسبة السحابية | 7 |
| 6 | التقنيات التشغيلية وإنترنت الأشياء | 6 |
| 7 | التدقيق الداخلي والخارجي | 4 |

مجموعها 81 ضابطا، وتستبعد الأداة ضوابط ما ليس لديكم من خدمات سحابية أو تقنيات تشغيلية وإنترنت أشياء أو حسابات تواصل اجتماعي أو تطوير برامج، وهذه قراءة منا لأن الوثيقة لا تذكر استثناءات.

### ما يتكرر

| الضابط | العمل | المدة |
| --- | --- | --- |
| 3.3.1 | تقييم الثغرات | كل 3 أشهر على الأقل |
| 3.3.4 | اختبار الاختراق | كل سنة |
| 7.2 | مراجعة خطة التدقيق الداخلي | كل سنة على الأقل |
| 7.3 | التدقيق الداخلي | كل سنة على الأقل |

وهناك تسعة ضوابط أخرى تتكرر ولا تحدد الوثيقة مدتها، مثل مراجعة السياسات والمخاطر، فتقترح الأداة سنة ولك أن تغيرها.

لا تذكر الوثيقة موعدا نهائيا للتطبيق ولا غرامة، ويطلب الضابط 4.2.5 إبلاغ المركز ومنظم القطاع بالحادث المتوسط أو العالي ولا يحدد عدد ساعات.

### ما تفعله الأداة

1. **تعرض الوثيقة غربال لؤلؤ** كل ثقب فيه ضابط تستقر فيه لؤلؤة حين تطبقه.
2. **تقيم جهتك** وتسجل المسؤول ومكان الدليل، ومع كل ضابط صفحته في الوثيقة.
3. **تحسب المواعيد** من آخر مرة نفذت فيها العمل وتضيفها إلى تقويمك.
4. **تكتب تقرير الحادث** بصيغة Word وفيه العناصر التي يطلبها الضابط 4.2.8.
5. **تعطيك النماذج** باللغتين، وهي سجل الأصول وسجل المخاطر وملحق المورد ونطاق اختبار الاختراق.
6. **تخرج التقرير** للطباعة والسجل لبرنامج Excel وملف التقييم لتكمله لاحقا.

يحسب المطبق كاملا والمطبق جزئيا نصفا، وما لم تقيمه يحسب غير مطبق، أما ما لا ينطبق فلا يدخل في الحساب.

يبقى كل شيء في متصفحك، فلا حساب ولا تتبع.

### سطر الأوامر وخادم MCP

أضف `--ar` إلى أي أمر من الأوامر أعلاه لتقرأ النتيجة بالعربية، وتجد إعداد خادم MCP وأدواته في القسم الإنجليزي.

### المصدر

الضوابط وأرقامها وصفحاتها من وثيقة المركز المنشورة بالإنجليزية، أما الصياغة المختصرة والترجمة العربية والأدلة والنماذج فمن عملنا، والمرجع هو وثيقة المركز.

### القرار رقم 36 لسنة 2026

أصدر المركز في 19 أغسطس 2026 [القرار رقم 36 لسنة 2026](https://www.ncsc.gov.bh/static_assets/documents/decision-36-2026.pdf) وبدأ العمل به من يوم صدوره، وهو يعتمد معايير الأمن السيبراني للقطاعات الحيوية وبرنامجا وطنيا لقياس النضج السيبراني وتقييما سنويا للمخاطر السيبرانية، ولا ينشر المركز المعايير بل يرسلها إلى الجهات الملزمة بها عبر قنوات آمنة، لذلك لا تشملها هذه الأداة، ولا يذكر القرار ضوابط عام 2022 ولا يلغيها بالاسم، فإن كانت جهتك في قطاع حيوي فارجع إلى المركز لمعرفة ما يلزمها.

المركز الوطني للأمن السيبراني في البحرين ودوره بين المراكز الوطنية في دول الخليج العربي في فصل الحوكمة من كتابي [الأمن السيبراني في الخليج العربي](https://cyberingulf.3li.info/).

</div>

---

Made by [Ali AlEnezi](https://3li.info/). MIT licence. Not affiliated with or endorsed by the National Cyber Security Center of Bahrain.
