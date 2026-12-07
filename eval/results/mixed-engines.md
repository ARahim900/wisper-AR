# Mixed Arabic and English: engine comparison

Run: 2026-12-07T04:25:04.517Z

Clips 11 to 18: Arabic sentences with English terms inside them. Word error rate: 0% is perfect. "English words kept" counts the English words of the script that the engine wrote in English. These figures describe raw text, before Claude repairs it. Read the side-by-side texts before drawing conclusions.

Clips 14, 16, 18 are scored in the word order they were read aloud (see scripts/as-spoken.json).

| Engine | Clips | Word error rate | Character error rate | Figures kept | English words kept |
|---|---|---|---|---|---|
| apple-on-device | 8 | 54.3% | 41.6% | 11 of 13 | 9 of 71 |
| elevenlabs-ar-en | 8 | 10.0% | 3.7% | 13 of 13 | 60 of 71 |
| elevenlabs-auto | 8 | 10.0% | 3.7% | 13 of 13 | 60 of 71 |
| whisper-ar-hint | 8 | 35.8% | 32.7% | 12 of 13 | 28 of 71 |
| whisper-ar | 8 | 50.0% | 49.5% | 10 of 13 | 17 of 71 |
| whisper-auto | 8 | 50.0% | 49.5% | 10 of 13 | 17 of 71 |
| whisper-large-v3-ar-hint | 8 | 30.2% | 29.3% | 12 of 13 | 38 of 71 |
| whisper-large-v3-ar | 8 | 46.3% | 46.1% | 12 of 13 | 13 of 71 |
| whisper-large-v3-auto | 8 | 46.3% | 46.1% | 12 of 13 | 13 of 71 |

## Side by side

### Clip 11

- **Script:** الـ STP اليوم فيه مشكلة في الـ blower رقم 2، والـ dissolved oxygen نزل إلى 0.8. كلمت الـ contractor وقال بيرسل الـ technician قبل الظهر.
- **apple-on-device** (47.6%): اليوم في مشكلة في Blow رقم اثنين Dis Vin نزل إلى Zero Point eight Contract وقال بيرسل Techno أشن قبل الظهر **Missing:** stp, blower, dissolved, oxygen, contractor, technician
- **elevenlabs-ar-en** (14.3%): ‫الـ SDP اليوم فيه مشكلة في الـ blower رقم 2. Dissolved oxygen نزل إلى 0.8. كلمت الـ contractor وقال بيرسل لي technician قبل الظهر.‬ **Missing:** stp
- **elevenlabs-auto** (14.3%): ‫الـ SDP اليوم فيه مشكلة في الـ blower رقم 2 dissolved oxygen نزل إلى 0.8. كلمت الـ contractor وقال بيرسل لي technician قبل الظهر.‬ **Missing:** stp
- **whisper-ar-hint** (38.1%): STP اليوم في مشكلة في البلاور رقم اثنين. نزل الى 0.8. كلمت الكنتراكتور وقال بيرسلي تكنيشن قبل الظهر. **Missing:** blower, dissolved, oxygen, contractor, technician
- **whisper-ar** (52.4%): الاس دي في اليوم في مشكلة في البلاور رقم اثنين ديسولف اوكسجين نزل الى 0.8 كلمت الكنتراكتور وقال بيرسل لي تكنيشن قبل الظهر **Missing:** stp, blower, dissolved, oxygen, contractor, technician
- **whisper-auto** (52.4%): الاس دي في اليوم في مشكلة في البلاور رقم اثنين ديسولف اوكسجين نزل الى 0.8 كلمت الكنتراكتور وقال بيرسل لي تكنيشن قبل الظهر **Missing:** stp, blower, dissolved, oxygen, contractor, technician
- **whisper-large-v3-ar-hint** (47.6%): الستي في اليوم في مشكلة في البلور رقم اثنين ديسولف اكسجين نزل الى 0.8 كلمت الكونتراكتور وقال بيرسل لي تكنيشن قبل الظهر **Missing:** stp, blower, dissolved, oxygen, contractor, technician
- **whisper-large-v3-ar** (47.6%): الستي في اليوم في مشكلة في البلور رقم 2 نزل الى 0.8 كلمت الكونتراكتور وقال بيرسل لي تكنيشن قبل الظهر **Missing:** stp, blower, dissolved, oxygen, contractor, technician
- **whisper-large-v3-auto** (47.6%): الستي في اليوم في مشكلة في البلور رقم 2 نزل الى 0.8 كلمت الكونتراكتور وقال بيرسل لي تكنيشن قبل الظهر **Missing:** stp, blower, dissolved, oxygen, contractor, technician

### Clip 12

- **Script:** أبغى الـ report مال الـ chiller plant قبل نهاية اليوم، وبالذات قراءات الـ BTU meters. لازم نتأكد إن الأرقام بالـ kilowatt hour thermal مش electrical.
- **apple-on-device** (40.9%): أبغى ريبورت مال تشيلر Bland قبل نهاية اليوم وبالذات قراءات بيتي U meters لازم نتأكد أن الأرقام كيلو واط Term مش Electrical **Missing:** report, chiller, plant, btu, kilowatt, hour, thermal
- **elevenlabs-ar-en** (13.6%): ‫أبغى الـ report مال الـ chiller plant قبل نهاية اليوم، وبالذات قراءات الـ BTU meter. لازم نتأكد إن الأرقام kilowatt thermal مش electrical.‬ **Missing:** meters, hour
- **elevenlabs-auto** (13.6%): ‫أبغى الـ report مال الـ chiller plant قبل نهاية اليوم، وبالذات قراءات الـ BTU meter. لازم نتأكد إن الأرقام kilowatt thermal مش electrical.‬ **Missing:** meters, hour
- **whisper-ar-hint** (36.4%): ابغى الريبورت مع الـ chiller plant قبل نهاية اليوم. وبالذات قراءات BTU meter. لازم نتأكد إن الأرقام كيلو وات ثيرمل مش إلكتريكا. **Missing:** report, meters, kilowatt, hour, thermal, electrical
- **whisper-ar** (50.0%): ابغى الريبورت مع التشيلر بلانت قبل نهاية اليوم وبالذات قراءات البيتيو ميتر لازم نتأكد ان الارقام كيلو وات ثيرمل مش الكتريكال **Missing:** report, chiller, plant, btu, meters, kilowatt, hour, thermal, electrical
- **whisper-auto** (50.0%): ابغى الريبورت مع التشيلر بلانت قبل نهاية اليوم وبالذات قراءات البيتيو ميتر لازم نتأكد ان الارقام كيلو وات ثيرمل مش الكتريكال **Missing:** report, chiller, plant, btu, meters, kilowatt, hour, thermal, electrical
- **whisper-large-v3-ar-hint** (63.6%): أريد تحديث عن chiller plant قبل نهاية اليوم و بالذات قراءات BTU meter يجب أن نتأكد أن الأرقام كيلو وات ثيرميل و ليست إلكتريكل **Missing:** report, meters, kilowatt, hour, thermal, electrical
- **whisper-large-v3-ar** (90.9%): اريد تحديث عن محطة تشيلر قبل نهاية اليوم و بالذات قراءات البي تي يو ميتر يجب ان نتأكد ان الالقام كيلو وات ثيرميل و ليست الالكتريكل **Missing:** report, chiller, plant, btu, meters, kilowatt, hour, thermal, electrical
- **whisper-large-v3-auto** (90.9%): اريد تحديث عن محطة تشيلر قبل نهاية اليوم و بالذات قراءات البي تي يو ميتر يجب ان نتأكد ان الالقام كيلو وات ثيرميل و ليست الالكتريكل **Missing:** report, chiller, plant, btu, meters, kilowatt, hour, thermal, electrical

### Clip 13

- **Script:** الـ AMC مال المصاعد بينتهي في شهر 3. لازم نجهز الـ tender documents ونرسلها للـ procurement هذا الأسبوع.
- **apple-on-device** (68.8%): ال سي مال مصاعد بينتهي شهر ثلاثة لازم تجهز تندر دنت ون رسلها لل Perform نت علشان هذا الأسبوع **Missing:** amc, tender, documents, procurement
- **elevenlabs-ar-en** (0.0%): ‫ الـ AMC مال المصاعد بينتهي في شهر 3. لازم نجهز الـ tender documents ونرسلها للـ procurement هذا الأسبوع.‬
- **elevenlabs-auto** (0.0%): ‫ الـ AMC مال المصاعد بينتهي في شهر 3. لازم نجهز الـ tender documents ونرسلها للـ procurement هذا الأسبوع.‬
- **whisper-ar-hint** (18.8%): AMC مال المصاعد بينتهي في شهر ثلاثة لازم نجهز Tender Document ونرسلها للبركيورمنت هذا الأسبوع. **Missing:** documents, procurement
- **whisper-ar** (31.3%): الامسي مال المصاعد بينتهي في شهر ثلاثة لازم نجهز التندر دوكمنت ونرسلها للبركيورمنت هذا الأسبوع **Missing:** amc, tender, documents, procurement
- **whisper-auto** (31.3%): الامسي مال المصاعد بينتهي في شهر ثلاثة لازم نجهز التندر دوكمنت ونرسلها للبركيورمنت هذا الأسبوع **Missing:** amc, tender, documents, procurement
- **whisper-large-v3-ar-hint** (31.3%): الامس مال المصاعد بينتهي في شهر ثلاثة لازم نجهز التندر ديكومنتز ونرسلها للبركيورمنت هذا الأسبوع **Missing:** amc, tender, documents, procurement
- **whisper-large-v3-ar** (31.3%): الامسي مال المصاعد بينتهي في شهر ثلاثة لازم نجهز التندر ديكومنت ونرسلها للبركيورمنت هذا الاسبوع **Missing:** amc, tender, documents, procurement
- **whisper-large-v3-auto** (31.3%): الامسي مال المصاعد بينتهي في شهر ثلاثة لازم نجهز التندر ديكومنت ونرسلها للبركيورمنت هذا الاسبوع **Missing:** amc, tender, documents, procurement

### Clip 14

- **Script:** Make sure all the generators are tested before that. مال الكهرباء بيكون يوم الجمعة من الساعة 6 الصبح إلى الساعة 2 الظهر. shutdown إن الـ Please tell the team
- **apple-on-device** (71.4%): ميك يور Greater Artist مال الكهرباء بيكون يوم الجمعة من 6:00 الصبح إلى 2:00 الظهر Please t me Tenth The Team Inn Shut Down **Missing:** make, sure, all, generators, are, tested, before, that, shutdown, tell, the
- **elevenlabs-ar-en** (10.7%): Make sure all the generators are tested before that. مال الكهربا بيكون يوم الجمعة من الساعة 6 الصبح إلى الساعة 2 الظهر. Shut down. إن الـ-- Please tell the team. **Missing:** shutdown
- **elevenlabs-auto** (10.7%): Make sure all the generators are tested before that. مال الكهربا بيكون يوم الجمعة من الساعة 6 الصبح إلى الساعة 2 الظهر. Shut down. إن الـ please tell the team. **Missing:** shutdown
- **whisper-ar-hint** (96.4%): تأكد أن كل مصطلات تستخدمين قبل ذلك. مال الكهرباء يكون يوم الجمعة من الساعة 6 الصبح إلى الساعة 2 ظهر. SHUT DOWN! إِنَّ إِنَّ إِنَّ إِنَّ إِنَّ إِنَّ إِنَّ إِنَّ إِنَّ إِنَّ إِنَّ إِنَّ إِنَّ إِنَّ إِنَّ **Missing:** make, sure, all, the, generators, are, tested, before, that, shutdown, please, tell, the, team
- **whisper-ar** (50.0%): تأكد بأن الجمعات يستخدمين قبل ذلك مال الكهرباء يكون يوم الجمعة من الساعة 6 الصبح إلى الساعة 2 ظهر shut down انه please tell the team **Missing:** make, sure, all, generators, are, tested, before, that, shutdown, the
- **whisper-auto** (50.0%): تأكد بأن الجمعات يستخدمين قبل ذلك مال الكهرباء يكون يوم الجمعة من الساعة 6 الصبح إلى الساعة 2 ظهر shut down انه please tell the team **Missing:** make, sure, all, generators, are, tested, before, that, shutdown, the
- **whisper-large-v3-ar-hint** (10.7%): Make sure all the generators are tested before that. مال الكهرباء بيكون يوم الجمعة من الساعة 6 الصبحي إلى الساعة 2 الظهر. Shut down. Please tell the team. **Missing:** shutdown
- **whisper-large-v3-ar** (64.3%): تأكد أن جميع الجنراتورز تم تجربتهم قبل ذلك الكهرباء يكون يوم الجمعة من الساعة 6 الصبحي إلى الساعة 2 الظهر اغلقوا ارجوكم اخبار المجموعة **Missing:** make, sure, all, the, generators, are, tested, before, that, shutdown, please, tell, the, team
- **whisper-large-v3-auto** (64.3%): تأكد أن جميع الجنراتورز تم تجربتهم قبل ذلك الكهرباء يكون يوم الجمعة من الساعة 6 الصبحي إلى الساعة 2 الظهر اغلقوا ارجوكم اخبار المجموعة **Missing:** make, sure, all, the, generators, are, tested, before, that, shutdown, please, tell, the, team

### Clip 15

- **Script:** يعني الـ flow meter في الـ zone 3 يقرأ 1250 cubic metres، بس الـ bulk meter يقرأ 1410. الفرق 160، يعني في leak أو الـ meter يحتاج calibration.
- **apple-on-device** (62.5%): يعني الفتر فيزون ثلاثة يقرأ 1250 Cici متر بس Balk متر يقرأ 1000 واربع 110 الفرق 160 يعني في لي والتر يحتاج كالبريشن **Missing:** 1410, flow, meter, zone, cubic, metres, bulk, meter, leak, meter, calibration
- **elevenlabs-ar-en** (8.3%): ‫ يعني الـ flow meter في الـ zone 3 يقرأ 1250 cubic meter، بس الـ bulk meter يقرأ 1410. الفرق 160، يعني فيه leak أو الـ meter يحتاج calibration.‬ **Missing:** metres
- **elevenlabs-auto** (8.3%): ‫ يعني الـ flow meter في الـ zone 3 يقرأ 1250 cubic meter، بس الـ bulk meter يقرأ 1410. الفرق 160، يعني فيه leak أو الـ meter يحتاج calibration.‬ **Missing:** metres
- **whisper-ar-hint** (58.3%): فلو ميتر في زون 3 يقرأ 1250 كيوبك ميتر بس البلك ميتر يقرأ 1410 كيوبك ميتر. الفرق 160 يعني فيه ليك أو الميتر يحتاج كاليبريشن. **Missing:** flow, meter, zone, cubic, metres, bulk, meter, leak, meter, calibration
- **whisper-ar** (50.0%): فلو ميتر في زون 3 يقرأ 1250 كيوبك ميتر بس البلك ميتر يقرأ 1410 الفرق 160 يعني فيه ليك او الميتر يحتاج كاليبريشن **Missing:** flow, meter, zone, cubic, metres, bulk, meter, leak, meter, calibration
- **whisper-auto** (50.0%): فلو ميتر في زون 3 يقرأ 1250 كيوبك ميتر بس البلك ميتر يقرأ 1410 الفرق 160 يعني فيه ليك او الميتر يحتاج كاليبريشن **Missing:** flow, meter, zone, cubic, metres, bulk, meter, leak, meter, calibration
- **whisper-large-v3-ar-hint** (16.7%): يعني flow meter في zone 3 يقرأ 1250 cubic meter بس بلوك meter يقرأ 1410 الفرق 160 يعني في ليك أو الميتر يحتاج calibration **Missing:** metres, bulk, leak
- **whisper-large-v3-ar** (45.8%): يعني الفلوميتر في الزون 3 يقرأ 1250 كيوبيك متر بس البولكميتر يقرأ 1410 الفرق 160 يعني فيه ليك أو الميتر يحتاج كاليبريشن **Missing:** flow, meter, zone, cubic, metres, bulk, meter, leak, meter, calibration
- **whisper-large-v3-auto** (45.8%): يعني الفلوميتر في الزون 3 يقرأ 1250 كيوبيك متر بس البولكميتر يقرأ 1410 الفرق 160 يعني فيه ليك أو الميتر يحتاج كاليبريشن **Missing:** flow, meter, zone, cubic, metres, bulk, meter, leak, meter, calibration

### Clip 16

- **Script:** وردوا علي BOQ المفروض 6,980.250. رجاءً راجعوا الـ contract والمبلغ مش صحيح. هم كاتبين 7,325.500 ريال، بس حسب الـ I reviewed the invoice
- **apple-on-device** (33.3%): وردوا علي 86.25 رجاء راجعوا ال Contract والمبلغ مش صحيح هم كاتبين 7325.5 ريال بس حسب Ivy **Missing:** 6980.25, boq, i, reviewed, the, invoice
- **elevenlabs-ar-en** (4.8%): ‫وردوا على BOQ المفروض 6980.25. رجاءً راجعوا الـ contract والمبلغ مش صحيح. هم كاتبين 7325.5 ريال، بس حسب الـ-- I review the invoice.‬ **Missing:** reviewed
- **elevenlabs-auto** (4.8%): ‫وردوا على BOQ المفروض 6980.25. رجاءً راجعوا الـ contract والمبلغ مش صحيح. هم كاتبين 7325.5 ريال، بس حسب الـ I review the invoice.‬ **Missing:** reviewed
- **whisper-ar-hint** (4.8%): وردوا على BOQ المفروض 6,980.25 رجاءً راجعوا الـ contract والمبلغ مش صحيح هم كاتبين 7,325.5 ريال بس حسب I review the invoice. **Missing:** reviewed
- **whisper-ar** (90.5%): وردوا على بي او كيو المفروض ستة الاف وتسعمية وثمانين فاصلة اثنين خمسة رجاء راجعوا الكنتراكت والمبلغ مش صحيح هم كاتبين سبعة الاف وثلاثمية وخمسة وعشرين فاصلة خمسة ريال بس حسب ال I review the invoice **Missing:** 6980.25, 7325.5, boq, contract, reviewed
- **whisper-auto** (90.5%): وردوا على بي او كيو المفروض ستة الاف وتسعمية وثمانين فاصلة اثنين خمسة رجاء راجعوا الكنتراكت والمبلغ مش صحيح هم كاتبين سبعة الاف وثلاثمية وخمسة وعشرين فاصلة خمسة ريال بس حسب ال I review the invoice **Missing:** 6980.25, 7325.5, boq, contract, reviewed
- **whisper-large-v3-ar-hint** (4.8%): وردوا على BOQ المفروض 6980.25 رجاء راجعوا الcontract والمبلغ مش صحيح هم كاتبين 7325.5 ريال بس حسب I review the invoice **Missing:** reviewed
- **whisper-large-v3-ar** (23.8%): وردوا على بي او كيو المفروض 6980.25 رجاء راجعوا الكونتراكت والمبلغ مش صحيح هم كاتبين 7325.5 ريال بس حسب I review the invoice **Missing:** boq, contract, reviewed
- **whisper-large-v3-auto** (23.8%): وردوا على بي او كيو المفروض 6980.25 رجاء راجعوا الكونتراكت والمبلغ مش صحيح هم كاتبين 7325.5 ريال بس حسب I review the invoice **Missing:** boq, contract, reviewed

### Clip 17

- **Script:** بكرة عندنا site visit مع الـ consultant الساعة 9. نبدأ من الـ pumping station وبعدين نروح الـ irrigation tanks. خلوا الـ as-built drawings جاهزة.
- **apple-on-device** (52.4%): بكرة عندنا Sid فزت مع الكون Sult 9:00 نبدأ من ال Pump Station وبعدين نروح ال action Tank خلوا Apt Doing جاهزة **Missing:** site, visit, consultant, pumping, irrigation, tanks, as, built, drawings
- **elevenlabs-ar-en** (14.3%): ‫بكرة عندنا site visit مع الـ consultant الساعة 9. نبدأ من الـ pumping station وبعدين نروح irrigation tanks. خلوا الـ asphalt drawing جاهزة.‬ **Missing:** as, built, drawings
- **elevenlabs-auto** (14.3%): ‫بكرة عندنا site visit مع الـ consultant الساعة 9. نبدأ من الـ pumping station وبعدين نروح irrigation tanks. خلوا الـ asphalt drawing جاهزة.‬ **Missing:** as, built, drawings
- **whisper-ar-hint** (14.3%): بكرة عندنا سايد فيزيت مع الكونسلتانت الساعة 9. نبدأ من الـ pumping station وبعدين نروح irrigation tanks. خلوا الـ as-built drawings جاهزة. **Missing:** site, visit, consultant
- **whisper-ar** (57.1%): بكرا لدينا سايد فيزيت مع الكنسلطانت الساعة 9 نبدأ من البومبينج ستيشن وبعدين نروح إرغيشن تانكس خلوا الاس بلت دروينج جاهزة **Missing:** site, visit, consultant, pumping, station, irrigation, tanks, as, built, drawings
- **whisper-auto** (57.1%): بكرا لدينا سايد فيزيت مع الكنسلطانت الساعة 9 نبدأ من البومبينج ستيشن وبعدين نروح إرغيشن تانكس خلوا الاس بلت دروينج جاهزة **Missing:** site, visit, consultant, pumping, station, irrigation, tanks, as, built, drawings
- **whisper-large-v3-ar-hint** (47.6%): بكرة عندنا سايت فيزيت مع الكونسلتنت الساعة 9. نبدأ من البومبينج ستيشن وبعدين نروح إيريجيشن تانكس. خلوا الاس بيلت دروينج جاهزة. **Missing:** site, visit, consultant, pumping, station, irrigation, tanks, as, built, drawings
- **whisper-large-v3-ar** (47.6%): بكرة عندنا سايت فيزيت مع الكونسلتنت الساعة 9 نبدأ من البومبينج ستيشن وبعدين نروح إيريجيشن تانكس خلوا الاس بلت دروينج جاهزة **Missing:** site, visit, consultant, pumping, station, irrigation, tanks, as, built, drawings
- **whisper-large-v3-auto** (47.6%): بكرة عندنا سايت فيزيت مع الكونسلتنت الساعة 9 نبدأ من البومبينج ستيشن وبعدين نروح إيريجيشن تانكس خلوا الاس بلت دروينج جاهزة **Missing:** site, visit, consultant, pumping, station, irrigation, tanks, as, built, drawings

### Clip 18

- **Script:** ثاني هذا الأسبوع visit نحتاج but the HVAC units are still not cooling properly. نشكركم على سرعة الاستجابة Regarding Building 4
- **apple-on-device** (57.1%): ثاني هذا الأسبوع فزت نحتاج باي Ustul Not Pro Fly نشكركم على سرعة الاستجابة Reading The Bing Four **Missing:** visit, but, hvac, units, are, still, cooling, properly, regarding, building
- **elevenlabs-ar-en** (14.3%): ‫ ثاني هذا الأسبوع visit نحتاج.‬ But the HVAC unit are still cooling properly. نشكركم على سرعة الاستجابة regarding the building 4. **Missing:** units, not
- **elevenlabs-auto** (14.3%): ‫ ثاني هذا الأسبوع visit نحتاج.‬ But the HVAC unit are still cooling properly. نشكركم على سرعة الاستجابة regarding the building 4. **Missing:** units, not
- **whisper-ar-hint** (19.0%): ثاني هذا الأسبوع visit نحتاج but the HVAC unit are still cooling properly. نشكركم على سرعة الاستجابة regarding the building floor. **Missing:** 4, units, not
- **whisper-ar** (19.0%): ثاني هذا الأسبوع visit نحتاج but the HVAC unit are still cooling properly نشكركم على سرعة الاستجابة regarding the building floor **Missing:** 4, units, not
- **whisper-auto** (19.0%): ثاني هذا الأسبوع visit نحتاج but the HVAC unit are still cooling properly نشكركم على سرعة الاستجابة regarding the building floor **Missing:** 4, units, not
- **whisper-large-v3-ar-hint** (19.0%): ثاني هذا الأسبوع فيزيت نحتاج but the HVAC units are still cooling properly نشكركم على سرعة الاستجابة regarding the building fall **Missing:** 4, visit, not
- **whisper-large-v3-ar** (19.0%): ثاني هذا الأسبوع visit نحتاج but the HVAC unit are still cooling properly نشكركم على سرعة الاستجابة regarding the building fall **Missing:** 4, units, not
- **whisper-large-v3-auto** (19.0%): ثاني هذا الأسبوع visit نحتاج but the HVAC unit are still cooling properly نشكركم على سرعة الاستجابة regarding the building fall **Missing:** 4, units, not
