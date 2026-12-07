# On-device dictation: how well did the iPhone hear it?

Run: 2026-12-07T04:17:23.949Z

Word error rate: 0% is perfect; 10% means about one word in ten is wrong. Character error rate is kinder to near-miss spellings. These figures describe the raw text, before Claude repairs it. Read the side-by-side texts before drawing conclusions.

| Group | Clips | Word error rate | Character error rate | Figures kept |
|---|---|---|---|---|
| All | 20 | 30.6% | 20.7% | 32 of 39 |
| English | 5 | 10.2% | 3.3% | 11 of 15 |
| Arabic | 5 | 11.2% | 4.1% | 8 of 8 |
| Mixed | 8 | 54.3% | 41.6% | 11 of 13 |
| Noisy place | 2 | 35.5% | 21.9% | 2 of 3 |

Clips 14, 16, 18 are scored in the word order they were read aloud (see scripts/as-spoken.json).

## Side by side

### Clip 01 (english): word error rate 11.4%

- **Script:** Good morning. Quick update on the sewage treatment plant. Um, blower number 2 tripped at 6:40 this morning. The standby blower is running and dissolved oxygen is back at 2.1 milligrams per litre. The contractor will be on site at 10 o'clock.
- **iPhone:** Good morning. quick update on the sewage treatment plant blower number two tripped at 640 this morning. The standby blower is running and dissolve oxygen is back at 2.1 mg per litre. The contractor will be on site at 10 o'clock
- **Missing figures:** 6, 40

### Clip 02 (english): word error rate 3.2%

- **Script:** The quotation for the annual maintenance contract is 18,450.750 Omani rials, excluding VAT. Last year we paid 16,900.000, so the increase is about 9.2 percent. Please ask them to justify it.
- **iPhone:** The quotation for the annual maintenance contract is 18,450.750 Omani real, excluding VAT. Last year we paid 16,900, so the increase is about 9.2%. Please ask them to justify it

### Clip 03 (english): word error rate 11.6%

- **Script:** Three actions from today's meeting. First, the contractor to submit the pump test report by Thursday. Second, we need a revised programme for the lifting station works. And third, uh, finance to confirm the budget code before we raise the purchase order.
- **iPhone:** Three action from today meeting: first, the contractor to submit the pump test report by Thursday second, we need a revise program for the lifting station works, and third a finance to confirm the budget code before we raise the purchase order

### Clip 04 (english): word error rate 12.5%

- **Script:** For the technical evaluation, bidder A scored 82 out of 100 and bidder B scored 74. Bidder A is stronger on methodology and local experience, but, you know, their delivery period is 16 weeks against 12 weeks for bidder B.
- **iPhone:** For the technical evaluation, bidder a scored a two out of hundred and bidder B scored seven four. bidder a is stronger on methodology and local experience, but you know their delivery period is 16 weeks against 12 weeks for the bidder B
- **Missing figures:** 82, 74

### Clip 05 (english): word error rate 12.5%

- **Script:** Hi, I'm running about 15 minutes late. Can you start the site walk without me? I'll join you at the chiller plant.
- **iPhone:** Hi, I'm running about 15 minutes late. Can you start the sidewalk without me? I will join you at the chiller plant

### Clip 06 (arabic): word error rate 31.6%

- **Script:** صباح الخير. أبغى أذكركم إن اجتماع الصيانة اليوم الساعة 11 في المكتب الرئيسي. لا تنسوا تجيبوا تقرير الأسبوع الماضي.
- **iPhone:** صباح الخير أبغى أذكرك أن الاجتماع الصيانة اليوم 11:00 في المكتب الرئيسي لا تنسى تجيبه تقرير الأسبوع الماضي

### Clip 07 (arabic): word error rate 8.3%

- **Script:** يعني المضخة رقم 3 في محطة الرفع واقفة من أمس. الفني قال إن المشكلة في المحرك ويحتاج قطعة غيار، والقطعة بتوصل بعد 5 أيام.
- **iPhone:** يعني المضخة رقم ثلاثة في محطة الرفع واقفة من أمس الفني قال أن المشكلة في المحرك ويحتاج قطع غيار والقطع بتوصل بعد خمسة أيام

### Clip 08 (arabic): word error rate 16.0%

- **Script:** نود إفادتكم بأن أعمال الصيانة الدورية لشبكة مياه الري ستبدأ يوم الأحد القادم وتستمر لمدة 3 أيام. نرجو التعاون وتقليل استهلاك المياه خلال هذه الفترة.
- **iPhone:** نود افادت كم بأن أعمال الصيانة الدورية لشبكة مياه رئيسة تبدأ يوم الاحد القادم وتستمر لمدة ثلاثة أيام نرجو التعاون وتقليل استهلاك المياه خلال هذه الفترة

### Clip 09 (arabic): word error rate 0.0%

- **Script:** استهلاك الماء هذا الشهر 42500 متر مكعب، والشهر الماضي كان 39800. الزيادة تقريباً 6.8 بالمئة.
- **iPhone:** استهلاك الماء هذا الشهر 42,500 متر مكعب والشهر الماضي كان 39,800 الزيادة تقريبا 6.8%

### Clip 10 (arabic): word error rate 0.0%

- **Script:** تمام، أنا في الطريق. بوصل الموقع بعد 20 دقيقة إن شاء الله.
- **iPhone:** تمام أنا في الطريق بوصل الموقع بعد 20 دقيقة إن شاء الله

### Clip 11 (mixed): word error rate 47.6%

- **Script:** الـ STP اليوم فيه مشكلة في الـ blower رقم 2، والـ dissolved oxygen نزل إلى 0.8. كلمت الـ contractor وقال بيرسل الـ technician قبل الظهر.
- **iPhone:** اليوم في مشكلة في Blow رقم اثنين Dis Vin نزل إلى Zero Point eight Contract وقال بيرسل Techno أشن قبل الظهر

### Clip 12 (mixed): word error rate 40.9%

- **Script:** أبغى الـ report مال الـ chiller plant قبل نهاية اليوم، وبالذات قراءات الـ BTU meters. لازم نتأكد إن الأرقام بالـ kilowatt hour thermal مش electrical.
- **iPhone:** أبغى ريبورت مال تشيلر Bland قبل نهاية اليوم وبالذات قراءات بيتي U meters لازم نتأكد أن الأرقام كيلو واط Term مش Electrical

### Clip 13 (mixed): word error rate 68.8%

- **Script:** الـ AMC مال المصاعد بينتهي في شهر 3. لازم نجهز الـ tender documents ونرسلها للـ procurement هذا الأسبوع.
- **iPhone:** ال سي مال مصاعد بينتهي شهر ثلاثة لازم تجهز تندر دنت ون رسلها لل Perform نت علشان هذا الأسبوع

### Clip 14 (mixed): word error rate 71.4%

- **Script:** Make sure all the generators are tested before that. مال الكهرباء بيكون يوم الجمعة من الساعة 6 الصبح إلى الساعة 2 الظهر. shutdown إن الـ Please tell the team
- **iPhone:** ميك يور Greater Artist مال الكهرباء بيكون يوم الجمعة من 6:00 الصبح إلى 2:00 الظهر Please t me Tenth The Team Inn Shut Down

### Clip 15 (mixed): word error rate 62.5%

- **Script:** يعني الـ flow meter في الـ zone 3 يقرأ 1250 cubic metres، بس الـ bulk meter يقرأ 1410. الفرق 160، يعني في leak أو الـ meter يحتاج calibration.
- **iPhone:** يعني الفتر فيزون ثلاثة يقرأ 1250 Cici متر بس Balk متر يقرأ 1000 واربع 110 الفرق 160 يعني في لي والتر يحتاج كالبريشن
- **Missing figures:** 1410

### Clip 16 (mixed): word error rate 33.3%

- **Script:** وردوا علي BOQ المفروض 6,980.250. رجاءً راجعوا الـ contract والمبلغ مش صحيح. هم كاتبين 7,325.500 ريال، بس حسب الـ I reviewed the invoice
- **iPhone:** وردوا علي 86.25 رجاء راجعوا ال Contract والمبلغ مش صحيح هم كاتبين 7325.5 ريال بس حسب Ivy
- **Missing figures:** 6980.25

### Clip 17 (mixed): word error rate 52.4%

- **Script:** بكرة عندنا site visit مع الـ consultant الساعة 9. نبدأ من الـ pumping station وبعدين نروح الـ irrigation tanks. خلوا الـ as-built drawings جاهزة.
- **iPhone:** بكرة عندنا Sid فزت مع الكون Sult 9:00 نبدأ من ال Pump Station وبعدين نروح ال action Tank خلوا Apt Doing جاهزة

### Clip 18 (mixed): word error rate 57.1%

- **Script:** ثاني هذا الأسبوع visit نحتاج but the HVAC units are still not cooling properly. نشكركم على سرعة الاستجابة Regarding Building 4
- **iPhone:** ثاني هذا الأسبوع فزت نحتاج باي Ustul Not Pro Fly نشكركم على سرعة الاستجابة Reading The Bing Four

### Clip 19 (mixed, noisy): word error rate 52.4%

- **Script:** الـ STP اليوم فيه مشكلة في الـ blower رقم 2، والـ dissolved oxygen نزل إلى 0.8. كلمت الـ contractor وقال بيرسل الـ technician قبل الظهر.
- **iPhone:** اليوم في مشكلة في البلور رقم اثنين disco off أكسجين نزل إلى Zero go eight كلمت Contract وقال بيرسل Technical قبل الظهر
- **Missing figures:** 0.8

### Clip 20 (english, noisy): word error rate 18.6%

- **Script:** Three actions from today's meeting. First, the contractor to submit the pump test report by Thursday. Second, we need a revised programme for the lifting station works. And third, uh, finance to confirm the budget code before we raise the purchase order.
- **iPhone:** Three actions from today meeting: Ferris, the contractor, to submit the pump test report by Thursday second. We need to revised program for the lifting station works and third finance to confirm the budget code before we raise any PO.
