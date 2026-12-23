-- بشري ماركت — السجاير والتبغ (٢٤ ديسمبر ٢٠٢٦)
-- الأسعار دي سعر الشركة الرسمي للمستهلك في مصر، كل صنف ومصدره وتاريخه متسجلين معاه.
-- اللي مفيش له سعر مؤكد: price = 0 و active = false (مخفي عن العميل لحد ما السعر يتأكد).
-- صور TEREA من متجر IQOS مصر الرسمي (iqos.com/eg). باقي السجاير أيقونات لحد ما تيجي صورة مطابقة.
insert into products (name, price, unit, cat, sub, sort, img, source_url, price_read_on, active)
select v.name, v.price, v.unit, v.cat, v.sub, v.sort, v.img, v.source_url, v.price_read_on, v.active
from (values
  ('ونيستون أحمر',78,'علبة','سجائر','',1,'p-239','https://www.egypttelegraph.com/article/295861/',date '2026-11-14',true),
  ('ونيستون أزرق',78,'علبة','سجائر','',2,'p-240','https://www.egypttelegraph.com/article/295861/',date '2026-11-14',true),
  ('ونيستون أبيض',0,'علبة','سجائر','',3,'p-241',null,null,false),
  ('ونيستون توت',0,'علبة','سجائر','',4,'p-242',null,null,false),
  ('L&M أحمر',88,'علبة','سجائر','',5,'p-243','https://www.elbalad.news/7227983',date '2026-12-22',true),
  ('L&M أبيض',88,'علبة','سجائر','',6,'p-244','https://www.elbalad.news/7227983',date '2026-12-22',true),
  ('L&M أزرق',88,'علبة','سجائر','',7,'p-245','https://www.elbalad.news/7227983',date '2026-12-22',true),
  ('L&M توت',0,'علبة','سجائر','',8,'p-246',null,null,false),
  ('ملبورو أبيض',109,'علبة','سجائر','',9,'p-247','https://www.elbalad.news/7227983',date '2026-12-22',true),
  ('ملبورو أحمر توت',0,'علبة','سجائر','',10,'p-248',null,null,false),
  ('ميرت أزرق',121,'علبة','سجائر','',11,'p-249','https://www.elbalad.news/7227983',date '2026-12-22',true),
  ('ميرت أصفر',121,'علبة','سجائر','',12,'p-250','https://www.elbalad.news/7227983',date '2026-12-22',true),
  ('كرافت أبيض',0,'علبة','سجائر','',13,'p-251',null,null,false),
  ('كرافت أحمر',0,'علبة','سجائر','',14,'p-252',null,null,false),
  ('كامل أصفر',86,'علبة','سجائر','',15,'p-253','https://www.egypttelegraph.com/article/295861/',date '2026-11-14',true),
  ('كامل أزرق',86,'علبة','سجائر','',16,'p-254','https://www.egypttelegraph.com/article/295861/',date '2026-11-14',true),
  ('كامل توت',0,'علبة','سجائر','',17,'p-255',null,null,false),
  ('جولد كوست',0,'علبة','سجائر','',18,'p-256',null,null,false),
  ('Davidoff Gold',109,'علبة','سجائر','',19,'p-257','https://aldawla24.com/2026/11/16/',date '2026-11-16',true),
  ('Davidoff Classic',109,'علبة','سجائر','',20,'p-258','https://aldawla24.com/2026/11/16/',date '2026-11-16',true),
  ('Davidoff White',109,'علبة','سجائر','',21,'p-259','https://aldawla24.com/2026/11/16/',date '2026-11-16',true),
  ('Davidoff One',0,'علبة','سجائر','',22,'p-260',null,null,false),
  ('Davidoff New Red',67,'علبة','سجائر','',23,'p-261','https://aldawla24.com/2026/11/16/',date '2026-11-16',true),
  ('Davidoff New Blue',67,'علبة','سجائر','',24,'p-262','https://aldawla24.com/2026/11/16/',date '2026-11-16',true),
  ('تايم أحمر',58,'علبة','سجائر','',25,'p-263','https://aldawla24.com/2026/11/16/',date '2026-11-16',true),
  ('تايم أزرق',58,'علبة','سجائر','',26,'p-264','https://aldawla24.com/2026/11/16/',date '2026-11-16',true),
  ('تايم أبيض',58,'علبة','سجائر','',27,'p-265','https://aldawla24.com/2026/11/16/',date '2026-11-16',true),
  ('تارجت أحمر',48,'علبة','سجائر','',28,'p-266','https://aldawla24.com/2026/11/16/',date '2026-11-16',true),
  ('تارجت أزرق',48,'علبة','سجائر','',29,'p-267','https://aldawla24.com/2026/11/16/',date '2026-11-16',true),
  ('تارجت أبيض',48,'علبة','سجائر','',30,'p-268','https://aldawla24.com/2026/11/16/',date '2026-11-16',true),
  ('ايكوس - الجهاز',0,'علبة','سجائر','',31,'p-269',null,null,false),
  ('TEREA Turquoise',88,'علبة','سجائر','',32,'p-270','https://www.iqos.com/eg/ar/heated-tobacco/buy-terea-bundles.html',date '2026-12-24',true),
  ('TEREA Silver',88,'علبة','سجائر','',33,'p-271','https://www.iqos.com/eg/ar/heated-tobacco/buy-terea-bundles.html',date '2026-12-24',true),
  ('TEREA Sienna',88,'علبة','سجائر','',34,'p-272','https://www.iqos.com/eg/ar/heated-tobacco/buy-terea-bundles.html',date '2026-12-24',true),
  ('TEREA Amber',88,'علبة','سجائر','',35,'p-273','https://www.iqos.com/eg/ar/heated-tobacco/buy-terea-bundles.html',date '2026-12-24',true),
  ('TEREA Arbor Pearl',93,'علبة','سجائر','',36,'p-274','https://www.iqos.com/eg/ar/heated-tobacco/buy-terea-bundles.html',date '2026-12-24',true),
  ('TEREA Purple Wave',88,'علبة','سجائر','',37,'p-275','https://www.iqos.com/eg/ar/heated-tobacco/buy-terea-bundles.html',date '2026-12-24',true),
  ('TEREA Russet',88,'علبة','سجائر','',38,'p-276','https://www.iqos.com/eg/ar/heated-tobacco/buy-terea-bundles.html',date '2026-12-24',true),
  ('TEREA Sun Pearl',93,'علبة','سجائر','',39,'p-277','https://www.iqos.com/eg/ar/heated-tobacco/buy-terea-bundles.html',date '2026-12-24',true),
  ('TEREA IQOS ILUMA',88,'علبة','سجائر','',40,'p-278','https://www.iqos.com/eg/ar/heated-tobacco/buy-terea-bundles.html',date '2026-12-24',true)
) as v(name, price, unit, cat, sub, sort, img, source_url, price_read_on, active)
where not exists (select 1 from products p where p.name = v.name);
