-- بشري ماركت — السجاير والتبغ (٢٤ ديسمبر ٢٠٢٦)
-- الأسعار دي سعر الشركة الرسمي للمستهلك في مصر، كل صنف ومصدره وتاريخه متسجلين معاه.
-- اللي مفيش له سعر مؤكد: price = 0 و active = false (مخفي عن العميل لحد ما السعر يتأكد).
-- صور TEREA من متجر IQOS مصر الرسمي (iqos.com/eg). باقي السجاير أيقونات لحد ما تيجي صورة مطابقة.
insert into products (name, price, unit, cat, sub, sort, img, source_url, price_read_on, active)
select v.name, v.price, v.unit, v.cat, v.sub, v.sort, v.img, v.source_url, v.price_read_on, v.active
from (values
  ('ونيستون أحمر',78,'علبة','سجاير','',1,'p-239','https://www.egypttelegraph.com/article/295861/',date '2026-11-14',true),
  ('ونيستون أزرق',78,'علبة','سجاير','',2,'p-240','https://www.egypttelegraph.com/article/295861/',date '2026-11-14',true),
  ('ونيستون أبيض',0,'علبة','سجاير','',3,'p-241',null,null,false),
  ('ونيستون توت',0,'علبة','سجاير','',4,'p-242',null,null,false),
  ('L&M أحمر',88,'علبة','سجاير','',5,'p-243','https://www.elbalad.news/7227983',date '2026-12-22',true),
  ('L&M أبيض',88,'علبة','سجاير','',6,'p-244','https://www.elbalad.news/7227983',date '2026-12-22',true),
  ('L&M أزرق',88,'علبة','سجاير','',7,'p-245','https://www.elbalad.news/7227983',date '2026-12-22',true),
  ('L&M توت',0,'علبة','سجاير','',8,'p-246',null,null,false),
  ('ملبورو أبيض',109,'علبة','سجاير','',9,'p-247','https://www.elbalad.news/7227983',date '2026-12-22',true),
  ('ملبورو أحمر توت',0,'علبة','سجاير','',10,'p-248',null,null,false),
  ('ميرت أزرق',121,'علبة','سجاير','',11,'p-249','https://www.elbalad.news/7227983',date '2026-12-22',true),
  ('ميرت أصفر',121,'علبة','سجاير','',12,'p-250','https://www.elbalad.news/7227983',date '2026-12-22',true),
  ('كرافت أبيض',0,'علبة','سجاير','',13,'p-251',null,null,false),
  ('كرافت أحمر',0,'علبة','سجاير','',14,'p-252',null,null,false),
  ('كامل أصفر',86,'علبة','سجاير','',15,'p-253','https://www.egypttelegraph.com/article/295861/',date '2026-11-14',true),
  ('كامل أزرق',86,'علبة','سجاير','',16,'p-254','https://www.egypttelegraph.com/article/295861/',date '2026-11-14',true),
  ('كامل توت',0,'علبة','سجاير','',17,'p-255',null,null,false),
  ('جولد كوست',0,'علبة','سجاير','',18,'p-256',null,null,false),
  ('Davidoff Gold',109,'علبة','سجاير','',19,'p-257','https://aldawla24.com/2026/11/16/',date '2026-11-16',true),
  ('Davidoff Classic',109,'علبة','سجاير','',20,'p-258','https://aldawla24.com/2026/11/16/',date '2026-11-16',true),
  ('Davidoff White',109,'علبة','سجاير','',21,'p-259','https://aldawla24.com/2026/11/16/',date '2026-11-16',true),
  ('Davidoff One',0,'علبة','سجاير','',22,'p-260',null,null,false),
  ('Davidoff New Red',67,'علبة','سجاير','',23,'p-261','https://aldawla24.com/2026/11/16/',date '2026-11-16',true),
  ('Davidoff New Blue',67,'علبة','سجاير','',24,'p-262','https://aldawla24.com/2026/11/16/',date '2026-11-16',true),
  ('تايم أحمر',58,'علبة','سجاير','',25,'p-263','https://aldawla24.com/2026/11/16/',date '2026-11-16',true),
  ('تايم أزرق',58,'علبة','سجاير','',26,'p-264','https://aldawla24.com/2026/11/16/',date '2026-11-16',true),
  ('تايم أبيض',58,'علبة','سجاير','',27,'p-265','https://aldawla24.com/2026/11/16/',date '2026-11-16',true),
  ('تارجت أحمر',48,'علبة','سجاير','',28,'p-266','https://aldawla24.com/2026/11/16/',date '2026-11-16',true),
  ('تارجت أزرق',48,'علبة','سجاير','',29,'p-267','https://aldawla24.com/2026/11/16/',date '2026-11-16',true),
  ('تارجت أبيض',48,'علبة','سجاير','',30,'p-268','https://aldawla24.com/2026/11/16/',date '2026-11-16',true),
  ('ايكوس - الجهاز',0,'علبة','سجاير','',31,'p-269',null,null,false),
  ('TEREA Turquoise',88,'علبة','سجاير','',32,'p-270','https://www.iqos.com/eg/ar/heated-tobacco/buy-terea-bundles.html',date '2026-12-24',true),
  ('TEREA Silver',88,'علبة','سجاير','',33,'p-271','https://www.iqos.com/eg/ar/heated-tobacco/buy-terea-bundles.html',date '2026-12-24',true),
  ('TEREA Sienna',88,'علبة','سجاير','',34,'p-272','https://www.iqos.com/eg/ar/heated-tobacco/buy-terea-bundles.html',date '2026-12-24',true),
  ('TEREA Amber',88,'علبة','سجاير','',35,'p-273','https://www.iqos.com/eg/ar/heated-tobacco/buy-terea-bundles.html',date '2026-12-24',true),
  ('TEREA Arbor Pearl',93,'علبة','سجاير','',36,'p-274','https://www.iqos.com/eg/ar/heated-tobacco/buy-terea-bundles.html',date '2026-12-24',true),
  ('TEREA Purple Wave',88,'علبة','سجاير','',37,'p-275','https://www.iqos.com/eg/ar/heated-tobacco/buy-terea-bundles.html',date '2026-12-24',true),
  ('TEREA Russet',88,'علبة','سجاير','',38,'p-276','https://www.iqos.com/eg/ar/heated-tobacco/buy-terea-bundles.html',date '2026-12-24',true),
  ('TEREA Sun Pearl',93,'علبة','سجاير','',39,'p-277','https://www.iqos.com/eg/ar/heated-tobacco/buy-terea-bundles.html',date '2026-12-24',true),
  ('TEREA IQOS ILUMA',88,'علبة','سجاير','',40,'p-278','https://www.iqos.com/eg/ar/heated-tobacco/buy-terea-bundles.html',date '2026-12-24',true)
) as v(name, price, unit, cat, sub, sort, img, source_url, price_read_on, active)
where not exists (select 1 from products p where p.name = v.name);

-- أجهزة IQOS: تلات موديلات منفصلة بسعرها الرسمي من iqos.com/eg (قراءة ٢٤ ديسمبر ٢٠٢٦)
-- المشرف يخفي الموديل اللي مش بيبيعه من تبويب الأصناف.
delete from products where name = 'ايكوس - الجهاز' and price = 0 and active = false;
insert into products (name, price, unit, cat, sub, sort, active, source_url, price_read_on) values
 ('IQOS ILUMA - الجهاز', 1700, 'جهاز', 'سجاير', '', 41, true, 'https://www.iqos.com/eg/ar/shop/iqos-iluma-kit-aoki-edition.html', date '2026-12-24'),
 ('IQOS ILUMA i - الجهاز', 2400, 'جهاز', 'سجاير', '', 42, true, 'https://www.iqos.com/eg/ar/shop/iluma-i-kit.html', date '2026-12-24'),
 ('IQOS ILUMA i ONE - الجهاز', 1200, 'جهاز', 'سجاير', '', 43, true, 'https://www.iqos.com/eg/ar/shop/iluma-i-one-kit-bundle.html', date '2026-12-24')
on conflict do nothing;
