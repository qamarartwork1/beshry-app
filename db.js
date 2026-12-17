/* ============================================================
   طبقة البيانات — نفس شكل جداول سوبابيز بالحرف
   كل الدوال async عشان لما نوصل سوبابيز نبدل الجسم بس
   الجداول: products, orders, order_items, drivers, settings
   ============================================================ */
const DB_KEY = 'beshry_app_v1';
const SEED_PRODUCTS = [{"name": "أرز مصري 5 كجم", "price": 185, "cat": "بقالة", "sub": "أرز", "unit": "شوال", "sort": 0}, {"name": "أرز مصري أبو كاس 1 كجم", "price": 42, "cat": "بقالة", "sub": "أرز", "unit": "كيس", "sort": 1}, {"name": "جبنة ريكفورد 100 جم", "price": 25, "cat": "بقالة", "sub": "بقالة عامة", "unit": "علبة", "sort": 2}, {"name": "عدس أصفر 500 جم", "price": 35, "cat": "بقالة", "sub": "بقوليات", "unit": "كيس", "sort": 3}, {"name": "عدس بجبة 500 جم", "price": 40, "cat": "بقالة", "sub": "بقوليات", "unit": "كيس", "sort": 4}, {"name": "بيكنج بودر 100 جم", "price": 15, "cat": "بقالة", "sub": "خبز وحلويات", "unit": "علبة", "sort": 5}, {"name": "فانيليا 20 مل", "price": 12, "cat": "بقالة", "sub": "خبز وحلويات", "unit": "زجاجة", "sort": 6}, {"name": "كاسترد 100 جم", "price": 18, "cat": "بقالة", "sub": "خبز وحلويات", "unit": "علبة", "sort": 7}, {"name": "خل أبيض 1 لتر", "price": 20, "cat": "بقالة", "sub": "خل وتوابل", "unit": "زجاجة", "sort": 8}, {"name": "ملح طعام 500 جم", "price": 8, "cat": "بقالة", "sub": "خل وتوابل", "unit": "كيس", "sort": 9}, {"name": "دقيق فاخر 1 كجم", "price": 30, "cat": "بقالة", "sub": "دقيق", "unit": "كيس", "sort": 10}, {"name": "دقيق فاخر 2 كجم", "price": 58, "cat": "بقالة", "sub": "دقيق", "unit": "كيس", "sort": 11}, {"name": "زيت زيتون بكر 500 مل", "price": 190, "cat": "بقالة", "sub": "زيوت", "unit": "زجاجة", "sort": 12}, {"name": "زيت عافية 1.8 لتر", "price": 165, "cat": "بقالة", "sub": "زيوت", "unit": "زجاجة", "sort": 13}, {"name": "زيت عباد الشمس 1 لتر", "price": 95, "cat": "بقالة", "sub": "زيوت", "unit": "زجاجة", "sort": 14}, {"name": "زيتون أخضر مخلل 500 جم", "price": 38, "cat": "بقالة", "sub": "زيوت", "unit": "برطمان", "sort": 15}, {"name": "سكر ناعم 1 كجم", "price": 38, "cat": "بقالة", "sub": "سكر", "unit": "كيس", "sort": 16}, {"name": "سكر ناعم 2 كجم", "price": 75, "cat": "بقالة", "sub": "سكر", "unit": "كيس", "sort": 17}, {"name": "حلاوة طحينية 500 جم", "price": 60, "cat": "بقالة", "sub": "مربات وعسل", "unit": "قطعة", "sort": 18}, {"name": "طحينة 400 جم", "price": 70, "cat": "بقالة", "sub": "مربات وعسل", "unit": "برطمان", "sort": 19}, {"name": "عسل نحل 500 جم", "price": 145, "cat": "بقالة", "sub": "مربات وعسل", "unit": "برطمان", "sort": 20}, {"name": "مربى مشمش 340 جم", "price": 45, "cat": "بقالة", "sub": "مربات وعسل", "unit": "برطمان", "sort": 21}, {"name": "شاي العروسة 100 فتلة", "price": 68, "cat": "بقالة", "sub": "مشروبات ساخنة", "unit": "علبة", "sort": 22}, {"name": "قهوة أبو عوف تركي 100 جم", "price": 95, "cat": "بقالة", "sub": "مشروبات ساخنة", "unit": "علبة", "sort": 23}, {"name": "نسكافيه جولد 100 جم", "price": 210, "cat": "بقالة", "sub": "مشروبات ساخنة", "unit": "برطمان", "sort": 24}, {"name": "بسطرمة 250 جم", "price": 165, "cat": "بقالة", "sub": "معلبات", "unit": "قطعة", "sort": 25}, {"name": "بسلة معلبة 400 جم", "price": 28, "cat": "بقالة", "sub": "معلبات", "unit": "علبة", "sort": 26}, {"name": "تونة ريو ماري 140 جم", "price": 55, "cat": "بقالة", "sub": "معلبات", "unit": "علبة", "sort": 27}, {"name": "تونة صن شاين 140 جم", "price": 62, "cat": "بقالة", "sub": "معلبات", "unit": "علبة", "sort": 28}, {"name": "ذرة حلوة معلبة 340 جم", "price": 35, "cat": "بقالة", "sub": "معلبات", "unit": "علبة", "sort": 29}, {"name": "سجق حلواني 500 جم", "price": 120, "cat": "بقالة", "sub": "معلبات", "unit": "علبة", "sort": 30}, {"name": "سردين معلب 120 جم", "price": 35, "cat": "بقالة", "sub": "معلبات", "unit": "علبة", "sort": 31}, {"name": "صلصة طماطم معلبة 400 جم", "price": 18, "cat": "بقالة", "sub": "معلبات", "unit": "علبة", "sort": 32}, {"name": "صلصة طماطم هاينز 320 جم", "price": 32, "cat": "بقالة", "sub": "معلبات", "unit": "علبة", "sort": 33}, {"name": "فول مدمس بيتي 400 جم", "price": 20, "cat": "بقالة", "sub": "معلبات", "unit": "علبة", "sort": 34}, {"name": "فول مدمس حدائق 400 جم", "price": 22, "cat": "بقالة", "sub": "معلبات", "unit": "علبة", "sort": 35}, {"name": "لانشون حلواني 250 جم", "price": 45, "cat": "بقالة", "sub": "معلبات", "unit": "علبة", "sort": 36}, {"name": "ماكريل معلب 140 جم", "price": 40, "cat": "بقالة", "sub": "معلبات", "unit": "علبة", "sort": 37}, {"name": "مشروم معلبة 400 جم", "price": 42, "cat": "بقالة", "sub": "معلبات", "unit": "علبة", "sort": 38}, {"name": "مكرونة اسباجتي 400 جم", "price": 17, "cat": "بقالة", "sub": "مكرونة", "unit": "كيس", "sort": 39}, {"name": "مكرونة ايطالية بينيه 400 جم", "price": 19, "cat": "بقالة", "sub": "مكرونة", "unit": "كيس", "sort": 40}, {"name": "مكرونة ريجينا 400 جم", "price": 18, "cat": "بقالة", "sub": "مكرونة", "unit": "كيس", "sort": 41}, {"name": "بيض أحمر طبق 30 بيضة", "price": 165, "cat": "ألبان وأجبان", "sub": "", "unit": "طبق", "sort": 42}, {"name": "بيض بلدي طبق 30 بيضة", "price": 175, "cat": "ألبان وأجبان", "sub": "", "unit": "طبق", "sort": 43}, {"name": "جبنة براميلي 500 جم", "price": 95, "cat": "ألبان وأجبان", "sub": "", "unit": "قطعة", "sort": 44}, {"name": "جبنة بوك مثلثات 8 قطع", "price": 32, "cat": "ألبان وأجبان", "sub": "", "unit": "علبة", "sort": 45}, {"name": "جبنة بيضاء دومتي 500 جم", "price": 78, "cat": "ألبان وأجبان", "sub": "", "unit": "علبة", "sort": 46}, {"name": "جبنة حلوم 250 جم", "price": 110, "cat": "ألبان وأجبان", "sub": "", "unit": "قطعة", "sort": 47}, {"name": "جبنة رومي اسطنبولي 250 جم", "price": 145, "cat": "ألبان وأجبان", "sub": "", "unit": "قطعة", "sort": 48}, {"name": "جبنة رومي قديمة 250 جم", "price": 165, "cat": "ألبان وأجبان", "sub": "", "unit": "قطعة", "sort": 49}, {"name": "جبنة شيدر شرائح لاكتيل 200 جم", "price": 92, "cat": "ألبان وأجبان", "sub": "", "unit": "علبة", "sort": 50}, {"name": "جبنة شيدر مبشورة 200 جم", "price": 85, "cat": "ألبان وأجبان", "sub": "", "unit": "علبة", "sort": 51}, {"name": "جبنة فيتا دومتي 500 جم", "price": 82, "cat": "ألبان وأجبان", "sub": "", "unit": "علبة", "sort": 52}, {"name": "جبنة قريش دومتي 500 جم", "price": 45, "cat": "ألبان وأجبان", "sub": "", "unit": "علبة", "sort": 53}, {"name": "جبنة كريمي بوك 275 جم", "price": 65, "cat": "ألبان وأجبان", "sub": "", "unit": "علبة", "sort": 54}, {"name": "جبنة كيري مربعات 8 قطع", "price": 45, "cat": "ألبان وأجبان", "sub": "", "unit": "علبة", "sort": 55}, {"name": "جبنة موزاريلا لاكتيل 200 جم", "price": 88, "cat": "ألبان وأجبان", "sub": "", "unit": "علبة", "sort": 56}, {"name": "حليب مبستر جهينة 1 لتر", "price": 40, "cat": "ألبان وأجبان", "sub": "", "unit": "لتر", "sort": 57}, {"name": "حليب مجفف نيدو 400 جم", "price": 175, "cat": "ألبان وأجبان", "sub": "", "unit": "علبة", "sort": 58}, {"name": "زبادي المراعي 170 جم", "price": 13, "cat": "ألبان وأجبان", "sub": "", "unit": "علبة", "sort": 59}, {"name": "زبادي جهينة 170 جم", "price": 12, "cat": "ألبان وأجبان", "sub": "", "unit": "علبة", "sort": 60}, {"name": "زبادي يوناني لاكتيل 150 جم", "price": 18, "cat": "ألبان وأجبان", "sub": "", "unit": "علبة", "sort": 61}, {"name": "زبدة لورباك 200 جم", "price": 95, "cat": "ألبان وأجبان", "sub": "", "unit": "قطعة", "sort": 62}, {"name": "سمنة فارم 700 جم", "price": 145, "cat": "ألبان وأجبان", "sub": "", "unit": "علبة", "sort": 63}, {"name": "قشطة بوك 170 جم", "price": 38, "cat": "ألبان وأجبان", "sub": "", "unit": "علبة", "sort": 64}, {"name": "لبن المراعي خالي الدسم 1 لتر", "price": 45, "cat": "ألبان وأجبان", "sub": "", "unit": "لتر", "sort": 65}, {"name": "لبن جهينة بيتي 1 لتر", "price": 38, "cat": "ألبان وأجبان", "sub": "", "unit": "لتر", "sort": 66}, {"name": "لبن جهينة كامل الدسم 1 لتر", "price": 42, "cat": "ألبان وأجبان", "sub": "", "unit": "لتر", "sort": 67}, {"name": "لبن رايب جهينة 850 مل", "price": 25, "cat": "ألبان وأجبان", "sub": "", "unit": "علبة", "sort": 68}, {"name": "لبنة بوك 400 جم", "price": 55, "cat": "ألبان وأجبان", "sub": "", "unit": "علبة", "sort": 69}, {"name": "جبنة كريمي مبردة 250 جم", "price": 70, "cat": "تلاجات", "sub": "أجبان مبردة", "unit": "علبة", "sort": 70}, {"name": "جبنة موزاريلا مبردة 400 جم", "price": 145, "cat": "تلاجات", "sub": "أجبان مبردة", "unit": "قطعة", "sort": 71}, {"name": "زبادي كبير 1 كجم", "price": 55, "cat": "تلاجات", "sub": "ألبان مبردة", "unit": "علبة", "sort": 72}, {"name": "لبن طازج معلب 1 لتر", "price": 45, "cat": "تلاجات", "sub": "ألبان مبردة", "unit": "لتر", "sort": 73}, {"name": "بيض مبرد طبق 30", "price": 180, "cat": "تلاجات", "sub": "بيض", "unit": "طبق", "sort": 74}, {"name": "جيلي مبرد 4 أكواب", "price": 25, "cat": "تلاجات", "sub": "حلويات مبردة", "unit": "باكت", "sort": 75}, {"name": "كيك مبرد بالشيكولاتة 400 جم", "price": 65, "cat": "تلاجات", "sub": "حلويات مبردة", "unit": "قطعة", "sort": 76}, {"name": "عصير برتقال طازج 1 لتر", "price": 55, "cat": "تلاجات", "sub": "عصائر طازجة", "unit": "زجاجة", "sort": 77}, {"name": "بسطرمة مبردة 250 جم", "price": 175, "cat": "تلاجات", "sub": "لحوم باردة", "unit": "قطعة", "sort": 78}, {"name": "لانشون فراخ مبرد 250 جم", "price": 55, "cat": "تلاجات", "sub": "لحوم باردة", "unit": "علبة", "sort": 79}, {"name": "لانشون لحمة مبرد 250 جم", "price": 60, "cat": "تلاجات", "sub": "لحوم باردة", "unit": "علبة", "sort": 80}, {"name": "سلطة تونة جاهزة 250 جم", "price": 45, "cat": "تلاجات", "sub": "وجبات جاهزة", "unit": "علبة", "sort": 81}, {"name": "بقسماط مطحون 300 جم", "price": 20, "cat": "مخبوزات", "sub": "", "unit": "كيس", "sort": 82}, {"name": "توست أبيض 400 جم", "price": 25, "cat": "مخبوزات", "sub": "", "unit": "كيس", "sort": 83}, {"name": "توست ريتش بيك 600 جم", "price": 38, "cat": "مخبوزات", "sub": "", "unit": "كيس", "sort": 84}, {"name": "عيش بلدي 10 أرغفة", "price": 12, "cat": "مخبوزات", "sub": "", "unit": "ربطة", "sort": 85}, {"name": "عيش فينو 5 قطع", "price": 15, "cat": "مخبوزات", "sub": "", "unit": "كيس", "sort": 86}, {"name": "كرواسون بالشيكولاتة", "price": 12, "cat": "مخبوزات", "sub": "", "unit": "قطعة", "sort": 87}, {"name": "كيك بالتمر 250 جم", "price": 30, "cat": "مخبوزات", "sub": "", "unit": "علبة", "sort": 88}, {"name": "آيس كريم فاميلي 1 لتر", "price": 85, "cat": "مجمدات", "sub": "", "unit": "علبة", "sort": 89}, {"name": "آيس كريم كونو 6 قطع", "price": 75, "cat": "مجمدات", "sub": "", "unit": "علبة", "sort": 90}, {"name": "بطاطس مقلية مكعبات 1 كجم", "price": 65, "cat": "مجمدات", "sub": "", "unit": "كيس", "sort": 91}, {"name": "بسلة مجمدة 400 جم", "price": 32, "cat": "مجمدات", "sub": "معلبات", "unit": "كيس", "sort": 92}, {"name": "جمبري مجمد 500 جم", "price": 220, "cat": "لحوم ودواجن", "sub": "", "unit": "كيس", "sort": 93}, {"name": "دجاج شيش طاووق مجمد 500 جم", "price": 120, "cat": "لحوم ودواجن", "sub": "", "unit": "كيس", "sort": 94}, {"name": "سمك بلطي مجمد 1 كجم", "price": 130, "cat": "لحوم ودواجن", "sub": "", "unit": "كيس", "sort": 95}, {"name": "فراخ كاملة طازجة", "price": 145, "cat": "لحوم ودواجن", "sub": "", "unit": "كجم", "sort": 96}, {"name": "لحمة بتلو مفرومة", "price": 380, "cat": "لحوم ودواجن", "sub": "", "unit": "كجم", "sort": 97}, {"name": "برتقال", "price": 25, "cat": "خضار وفاكهة", "sub": "", "unit": "كجم", "sort": 98}, {"name": "بصل", "price": 15, "cat": "خضار وفاكهة", "sub": "", "unit": "كجم", "sort": 99}, {"name": "بطاطس", "price": 22, "cat": "خضار وفاكهة", "sub": "", "unit": "كجم", "sort": 100}, {"name": "تفاح أحمر", "price": 65, "cat": "خضار وفاكهة", "sub": "", "unit": "كجم", "sort": 101}, {"name": "خيار", "price": 20, "cat": "خضار وفاكهة", "sub": "", "unit": "كجم", "sort": 102}, {"name": "طماطم", "price": 18, "cat": "خضار وفاكهة", "sub": "", "unit": "كجم", "sort": 103}, {"name": "فراولة", "price": 60, "cat": "خضار وفاكهة", "sub": "", "unit": "كجم", "sort": 104}, {"name": "فلفل ألوان", "price": 45, "cat": "خضار وفاكهة", "sub": "", "unit": "كجم", "sort": 105}, {"name": "ليمون", "price": 40, "cat": "خضار وفاكهة", "sub": "", "unit": "كجم", "sort": 106}, {"name": "موز", "price": 35, "cat": "خضار وفاكهة", "sub": "", "unit": "كجم", "sort": 107}, {"name": "حليب شوكولاتة جهينة 180 مل", "price": 12, "cat": "مشروبات", "sub": "", "unit": "علبة", "sort": 108}, {"name": "عصير بيتي برتقال 1 لتر", "price": 32, "cat": "مشروبات", "sub": "", "unit": "كرتونة", "sort": 109}, {"name": "عصير جهينة برتقال 1 لتر", "price": 35, "cat": "مشروبات", "sub": "", "unit": "كرتونة", "sort": 110}, {"name": "عصير دومتي تفاح 1 لتر", "price": 36, "cat": "مشروبات", "sub": "", "unit": "كرتونة", "sort": 111}, {"name": "عصير مانجو جهينة 1 لتر", "price": 38, "cat": "مشروبات", "sub": "", "unit": "كرتونة", "sort": 112}, {"name": "شاي أخضر تويننجز 25 فتلة", "price": 75, "cat": "مشروبات", "sub": "مشروبات ساخنة", "unit": "علبة", "sort": 113}, {"name": "شاي ليبتون أكياس 25 فتلة", "price": 45, "cat": "مشروبات", "sub": "مشروبات ساخنة", "unit": "علبة", "sort": 114}, {"name": "قهوة سريعة التحضير إكسترا 100 جم", "price": 95, "cat": "مشروبات", "sub": "مشروبات ساخنة", "unit": "برطمان", "sort": 115}, {"name": "بيبسي 1 لتر", "price": 25, "cat": "مياه", "sub": "", "unit": "زجاجة", "sort": 116}, {"name": "بيبسي دايت 320 مل", "price": 15, "cat": "مياه", "sub": "", "unit": "كانز", "sort": 117}, {"name": "سبرايت 1 لتر", "price": 24, "cat": "مياه", "sub": "", "unit": "زجاجة", "sort": 118}, {"name": "شويبس تونيك 300 مل", "price": 18, "cat": "مياه", "sub": "", "unit": "زجاجة", "sort": 119}, {"name": "عصير كابي 250 مل", "price": 10, "cat": "مياه", "sub": "", "unit": "كرتونة", "sort": 120}, {"name": "فانتا برتقال 1 لتر", "price": 24, "cat": "مياه", "sub": "", "unit": "زجاجة", "sort": 121}, {"name": "كوكاكولا 1 لتر", "price": 25, "cat": "مياه", "sub": "", "unit": "زجاجة", "sort": 122}, {"name": "كوكاكولا كانز 320 مل", "price": 15, "cat": "مياه", "sub": "", "unit": "كانز", "sort": 123}, {"name": "مياه أكوا 600 مل", "price": 6, "cat": "مياه", "sub": "", "unit": "زجاجة", "sort": 124}, {"name": "مياه بركة 600 مل", "price": 5, "cat": "مياه", "sub": "", "unit": "زجاجة", "sort": 125}, {"name": "مياه حياة 1.5 لتر", "price": 9, "cat": "مياه", "sub": "", "unit": "زجاجة", "sort": 126}, {"name": "مياه دلتا 1.5 لتر", "price": 9, "cat": "مياه", "sub": "", "unit": "زجاجة", "sort": 127}, {"name": "مياه غازية بيتي كولا 1 لتر", "price": 14, "cat": "مياه", "sub": "", "unit": "زجاجة", "sort": 128}, {"name": "مياه نستله 1.5 لتر", "price": 10, "cat": "مياه", "sub": "", "unit": "زجاجة", "sort": 129}, {"name": "بذور عباد الشمس 100 جم", "price": 20, "cat": "سناكس", "sub": "", "unit": "كيس", "sort": 130}, {"name": "بسكويت أوريو", "price": 25, "cat": "سناكس", "sub": "", "unit": "باكت", "sort": 131}, {"name": "بسكويت لوكر ويفر 30 جم", "price": 8, "cat": "سناكس", "sub": "", "unit": "قطعة", "sort": 132}, {"name": "تاكيس نار 150 جم", "price": 22, "cat": "سناكس", "sub": "", "unit": "كيس", "sort": 133}, {"name": "دوريتوس رانش 150 جم", "price": 25, "cat": "سناكس", "sub": "", "unit": "كيس", "sort": 134}, {"name": "شيبسي بالملح 170 جم", "price": 20, "cat": "سناكس", "sub": "", "unit": "كيس", "sort": 135}, {"name": "شيبسي طماطم 170 جم", "price": 20, "cat": "سناكس", "sub": "", "unit": "كيس", "sort": 136}, {"name": "فشار ميكروويف 100 جم", "price": 15, "cat": "سناكس", "sub": "", "unit": "كيس", "sort": 137}, {"name": "كراكرز بالجبنة 60 جم", "price": 10, "cat": "سناكس", "sub": "", "unit": "كيس", "sort": 138}, {"name": "لب سوبر 100 جم", "price": 25, "cat": "سناكس", "sub": "", "unit": "كيس", "sort": 139}, {"name": "مكسرات مشكلة 250 جم", "price": 145, "cat": "سناكس", "sub": "", "unit": "كيس", "sort": 140}, {"name": "فول سوداني مملح 200 جم", "price": 40, "cat": "سناكس", "sub": "معلبات", "unit": "كيس", "sort": 141}, {"name": "بسكويت توك 40 جم", "price": 10, "cat": "بسكوت وحلويات", "sub": "", "unit": "قطعة", "sort": 142}, {"name": "بسكويت جولدن 150 جم", "price": 20, "cat": "بسكوت وحلويات", "sub": "", "unit": "باكت", "sort": 143}, {"name": "بسكويت شاي بسكو مصر 400 جم", "price": 35, "cat": "بسكوت وحلويات", "sub": "", "unit": "علبة", "sort": 144}, {"name": "بونبوني شيكولاتة 250 جم", "price": 60, "cat": "بسكوت وحلويات", "sub": "", "unit": "كيس", "sort": 145}, {"name": "جيلي فروت 70 جم", "price": 10, "cat": "بسكوت وحلويات", "sub": "", "unit": "كيس", "sort": 146}, {"name": "شيكولاتة جالاكسي 80 جم", "price": 40, "cat": "بسكوت وحلويات", "sub": "", "unit": "قطعة", "sort": 147}, {"name": "شيكولاتة كادبوري 90 جم", "price": 45, "cat": "بسكوت وحلويات", "sub": "", "unit": "قطعة", "sort": 148}, {"name": "كريم كراميل 100 جم", "price": 20, "cat": "بسكوت وحلويات", "sub": "", "unit": "علبة", "sort": 149}, {"name": "كيت كات 4 أصابع", "price": 25, "cat": "بسكوت وحلويات", "sub": "", "unit": "قطعة", "sort": 150}, {"name": "كيك تورتة اسفنجية 400 جم", "price": 55, "cat": "بسكوت وحلويات", "sub": "", "unit": "قطعة", "sort": 151}, {"name": "كيك مولتو شيكولاتة", "price": 15, "cat": "بسكوت وحلويات", "sub": "", "unit": "قطعة", "sort": 152}, {"name": "مصاصة شيكولاتة 20 قطعة", "price": 30, "cat": "بسكوت وحلويات", "sub": "", "unit": "كيس", "sort": 153}, {"name": "ويفر نوتيلا 30 جم", "price": 12, "cat": "بسكوت وحلويات", "sub": "", "unit": "قطعة", "sort": 154}, {"name": "حلاوة سمسم 250 جم", "price": 45, "cat": "بسكوت وحلويات", "sub": "مربات وعسل", "unit": "قطعة", "sort": 155}, {"name": "برسيل مسحوق 2.5 كجم", "price": 195, "cat": "منظفات", "sub": "", "unit": "كيس", "sort": 156}, {"name": "سائل أطباق بريل 500 مل", "price": 35, "cat": "منظفات", "sub": "", "unit": "زجاجة", "sort": 157}, {"name": "صابون سائل فيري 750 مل", "price": 68, "cat": "منظفات", "sub": "", "unit": "زجاجة", "sort": 158}, {"name": "صابون لوكس 3 قطع", "price": 30, "cat": "منظفات", "sub": "", "unit": "باكت", "sort": 159}, {"name": "كلور كلوروكس 1 لتر", "price": 28, "cat": "منظفات", "sub": "", "unit": "زجاجة", "sort": 160}, {"name": "معجون أسنان سيجنال 100 مل", "price": 42, "cat": "منظفات", "sub": "", "unit": "أنبوبة", "sort": 161}, {"name": "معطر جو إير ويك", "price": 55, "cat": "منظفات", "sub": "", "unit": "علبة", "sort": 162}, {"name": "ملمع زجاج 500 مل", "price": 30, "cat": "منظفات", "sub": "", "unit": "زجاجة", "sort": 163}, {"name": "منظف أرضيات فلاش 1 لتر", "price": 40, "cat": "منظفات", "sub": "", "unit": "زجاجة", "sort": 164}, {"name": "شامبو صن سيلك 400 مل", "price": 95, "cat": "عناية شخصية", "sub": "", "unit": "زجاجة", "sort": 165}, {"name": "شامبو هيد اند شولدرز 400 مل", "price": 185, "cat": "عناية شخصية", "sub": "", "unit": "زجاجة", "sort": 166}, {"name": "صابون ديتول 4 قطع", "price": 55, "cat": "عناية شخصية", "sub": "", "unit": "باكت", "sort": 167}, {"name": "غسول فم ليسترين 500 مل", "price": 120, "cat": "عناية شخصية", "sub": "", "unit": "زجاجة", "sort": 168}, {"name": "فرشاة أسنان أورال بي", "price": 25, "cat": "عناية شخصية", "sub": "", "unit": "قطعة", "sort": 169}, {"name": "فوط صحية أولويز 10", "price": 35, "cat": "عناية شخصية", "sub": "", "unit": "باكت", "sort": 170}, {"name": "كريم جرجس 150 مل", "price": 40, "cat": "عناية شخصية", "sub": "", "unit": "علبة", "sort": 171}, {"name": "مزيل عرق ريكسونا", "price": 65, "cat": "عناية شخصية", "sub": "", "unit": "قطعة", "sort": 172}, {"name": "معجون أسنان كولجيت 100 مل", "price": 38, "cat": "عناية شخصية", "sub": "", "unit": "أنبوبة", "sort": 173}, {"name": "أكياس حفظ طعام 50 كيس", "price": 22, "cat": "ورقيات ومستلزمات منزلية", "sub": "أكياس", "unit": "باكت", "sort": 174}, {"name": "أكياس قمامة 30 كيس", "price": 25, "cat": "ورقيات ومستلزمات منزلية", "sub": "أكياس", "unit": "باكت", "sort": 175}, {"name": "فويل ألومنيوم 10 متر", "price": 35, "cat": "ورقيات ومستلزمات منزلية", "sub": "مطبخ", "unit": "رول", "sort": 176}, {"name": "مناديل كلينكس 200", "price": 35, "cat": "ورقيات ومستلزمات منزلية", "sub": "مناديل", "unit": "علبة", "sort": 177}, {"name": "مناديل مطبخ 2 رول", "price": 30, "cat": "ورقيات ومستلزمات منزلية", "sub": "مناديل", "unit": "باكت", "sort": 178}, {"name": "ورق تواليت فاين 6 رول", "price": 48, "cat": "ورقيات ومستلزمات منزلية", "sub": "ورق", "unit": "باكت", "sort": 179}, {"name": "حليب أطفال ببيلاك 2 — 400 جم", "price": 195, "cat": "مستلزمات أطفال", "sub": "ألبان أطفال", "unit": "علبة", "sort": 180}, {"name": "حفاضات بامبرز مقاس 3", "price": 235, "cat": "مستلزمات أطفال", "sub": "حفاضات", "unit": "باكت", "sort": 181}, {"name": "حفاضات مولفيكس مقاس 3", "price": 210, "cat": "مستلزمات أطفال", "sub": "حفاضات", "unit": "باكت", "sort": 182}, {"name": "مناديل مبللة جونسون 72", "price": 45, "cat": "مستلزمات أطفال", "sub": "مناديل مبللة", "unit": "باكت", "sort": 183}, {"name": "إل إم أحمر", "price": 75, "cat": "سجائر", "sub": "", "unit": "علبة", "sort": 184}, {"name": "إل إم أزرق", "price": 75, "cat": "سجائر", "sub": "", "unit": "علبة", "sort": 185}, {"name": "بوند أزرق", "price": 45, "cat": "سجائر", "sub": "", "unit": "علبة", "sort": 186}, {"name": "فيسروي", "price": 25, "cat": "سجائر", "sub": "", "unit": "علبة", "sort": 187}, {"name": "كليوباترا بوكس", "price": 45, "cat": "سجائر", "sub": "", "unit": "علبة", "sort": 188}, {"name": "كليوباترا سوبر", "price": 40, "cat": "سجائر", "sub": "", "unit": "علبة", "sort": 189}, {"name": "مارلبورو أحمر", "price": 95, "cat": "سجائر", "sub": "", "unit": "علبة", "sort": 190}, {"name": "مارلبورو جولد", "price": 95, "cat": "سجائر", "sub": "", "unit": "علبة", "sort": 191}, {"name": "ميريت أزرق", "price": 80, "cat": "سجائر", "sub": "", "unit": "علبة", "sort": 192}, {"name": "ميريت أصفر", "price": 80, "cat": "سجائر", "sub": "", "unit": "علبة", "sort": 193}, {"name": "نكست أحمر", "price": 60, "cat": "سجائر", "sub": "", "unit": "علبة", "sort": 194}, {"name": "وينستون أزرق", "price": 70, "cat": "سجائر", "sub": "", "unit": "علبة", "sort": 195}];

/* مفيش طيارين جاهزين — المشرف هو اللي بيضيفهم */
const SEED_DRIVERS = [];

const SEED_SETTINGS = {
  shop_name: 'بشري ماركت',
  shop_phone: '01101906143',
  supervisor_code: '1234',
  free_delivery: 'on',
  free_delivery_until: '2027-01-31',
  free_delivery_note: 'التوصيل مجاني لفترة محدودة'
};

function freshDB() {
  return {
    products: SEED_PRODUCTS.map((p, i) => ({
      id: 'p-' + (i + 1), name: p.name, price: p.price, cat: p.cat, unit: p.unit,
      active: true, sort: p.sort
    })),
    orders: [],
    order_items: [],
    drivers: SEED_DRIVERS.slice(),
    settings: Object.assign({}, SEED_SETTINGS),
    counter: 1000
  };
}

let DB = null;
function dbLoad() {
  if (DB) return DB;
  try {
    const raw = localStorage.getItem(DB_KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      if (parsed && Array.isArray(parsed.products) && parsed.products.length) { DB = parsed; return DB; }
    }
  } catch (e) { /* fall through to a fresh seed */ }
  DB = freshDB();
  dbSave();
  return DB;
}
function dbSave() { try { localStorage.setItem(DB_KEY, JSON.stringify(DB)); } catch (e) {} }

/* ---------- الواجهة اللي التطبيق بيتكلم بيها (تتبدل بسوبابيز بعدين) ---------- */
const API = {
  async settings() { return Object.assign({}, dbLoad().settings); },
  async saveSettings(patch) { const d = dbLoad(); Object.assign(d.settings, patch); dbSave(); return d.settings; },

  async products() {
    return dbLoad().products.filter(p => p.active).sort((a, b) => a.sort - b.sort);
  },
  async allProducts() { return dbLoad().products.slice().sort((a, b) => a.sort - b.sort); },
  async updateProduct(id, patch) {
    const d = dbLoad();
    const p = d.products.find(x => x.id === id);
    if (p) { Object.assign(p, patch); dbSave(); }
    return p;
  },
  async addProduct(row) {
    const d = dbLoad();
    const p = { id: 'p-' + Date.now().toString(36), name: row.name, price: row.price, cat: row.cat, unit: row.unit, active: true, sort: (d.products.reduce((a, x) => Math.max(a, x.sort), 0) || 0) + 1 };
    d.products.push(p); dbSave(); return p;
  },

  async drivers() { return dbLoad().drivers.filter(d => d.active); },
  async allDrivers() { return dbLoad().drivers.slice(); },
  async setDriverActive(id, active) {
    const d = dbLoad();
    const x = d.drivers.find(v => v.id === id);
    if (x) { x.active = !!active; dbSave(); }
    return x;
  },
  async addDriver(row) {
    const d = dbLoad();
    const drv = { id: 'drv-' + (d.drivers.length + 1) + '-' + Date.now().toString(36), name: row.name, phone: row.phone, code: row.code, active: true };
    d.drivers.push(drv); dbSave(); return drv;
  },
  async driverByCode(code) { return dbLoad().drivers.find(d => d.active && d.code === String(code)) || null; },
  async supervisorByCode(code) { return dbLoad().settings.supervisor_code === String(code); },

  async createOrder(order, items) {
    const d = dbLoad();
    d.counter = (d.counter || 1000) + 1;
    const row = Object.assign({
      id: 'ord-' + Date.now().toString(36) + '-' + Math.floor(Math.random() * 999),
      code: 'B-' + d.counter,
      status: 'new',
      driver_id: null,
      created_at: new Date().toISOString(),
      accepted_at: null,
      delivered_at: null
    }, order);
    d.orders.push(row);
    items.forEach((it, i) => d.order_items.push(Object.assign({
      id: row.id + '-i' + i, order_id: row.id
    }, it)));
    dbSave();
    return row;
  },

  async orders(filter) {
    const d = dbLoad();
    let rows = d.orders.slice();
    if (filter && filter.phone) rows = rows.filter(o => o.customer_phone === filter.phone);
    if (filter && filter.driver_id) rows = rows.filter(o => o.driver_id === filter.driver_id);
    if (filter && filter.status) rows = rows.filter(o => o.status === filter.status);
    rows.sort((a, b) => (a.created_at < b.created_at ? 1 : -1));
    return rows.map(o => Object.assign({}, o, { items: d.order_items.filter(i => i.order_id === o.id) }));
  },

  async order(id) {
    const d = dbLoad();
    const o = d.orders.find(x => x.id === id);
    if (!o) return null;
    return Object.assign({}, o, { items: d.order_items.filter(i => i.order_id === o.id) });
  },

  async updateOrder(id, patch) {
    const d = dbLoad();
    const o = d.orders.find(x => x.id === id);
    if (!o) return null;
    Object.assign(o, patch);
    dbSave();
    return o;
  },

  async driver(id) { return dbLoad().drivers.find(d => d.id === id) || null; }
};

/* ---------- أدوات مساعدة ---------- */
const STATUS = {
  new: { label: 'طلب جديد', cls: 'st-new', step: 1 },
  assigned: { label: 'مع الطيار', cls: 'st-assigned', step: 2 },
  onway: { label: 'في الطريق', cls: 'st-onway', step: 3 },
  done: { label: 'اتسلّم', cls: 'st-done', step: 4 },
  canceled: { label: 'ملغي', cls: 'st-cancel', step: 0 }
};
function money(n) { const v = Math.round((Number(n) || 0) * 100) / 100; return v.toLocaleString('en-US', { maximumFractionDigits: 2 }); }
function esc(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c])); }
function qty(n) { const v = Math.round(n * 100) / 100; return Number.isInteger(v) ? String(v) : String(v); }
function timeAgo(iso) {
  const t = new Date(iso).getTime(); const mins = Math.round((Date.now() - t) / 60000);
  if (mins < 1) return 'دلوقتي';
  if (mins < 60) return 'قبل ' + mins + ' دقيقة';
  const h = Math.round(mins / 60);
  if (h < 24) return 'قبل ' + h + ' ساعة';
  return 'قبل ' + Math.round(h / 24) + ' يوم';
}
function waLink(phone, text) { return 'https://wa.me/2' + String(phone).replace(/\D/g, '').replace(/^20/, '').replace(/^0/, '') + (text ? '?text=' + encodeURIComponent(text) : ''); }
