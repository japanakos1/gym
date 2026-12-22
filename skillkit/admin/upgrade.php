<?php
require_once __DIR__.'/../includes/functions.php'; require_admin();
$db=db();
// Διόρθωση περιγραφών από το παλιό setup.php (η σειρά των αναθέσεων έχει σημασία)
$db->exec("UPDATE tools SET description_en=description_el, description_el=tool_type, tool_type=slug WHERE description_en IS NULL");
$db->exec("INSERT IGNORE INTO categories(slug,name_el,name_en) VALUES('webdev','Web Development','Web Development')");
$new=[
['marketing','content-plan','Πλάνο αναρτήσεων','Content planner','8 ιδέες για 4 εβδομάδες.','8 ideas over 4 weeks.','📆'],
['webdev','robots-sitemap','Robots.txt & Sitemap','Robots.txt & sitemap','Βασικά αρχεία SEO για το site.','Basic SEO files.','🤖'],
['marketing','qr-code','Δημιουργία QR code','QR code generator','QR για μενού, κάρτα ή βιτρίνα.','QR for menus, cards or shop windows.','🔳'],
['marketing','post-length','Έλεγχος μήκους ανάρτησης','Post length checker','Όρια χαρακτήρων ανά δίκτυο.','Character limits per network.','📝'],
['marketing','utm-link','Σύνδεσμοι καμπάνιας UTM','UTM link builder','Δες από πού έρχονται οι επισκέπτες.','Track where visitors come from.','🎯'],
['webdev','contact-link','Σύνδεσμος WhatsApp / Viber','WhatsApp / Viber link','Κουμπί επικοινωνίας για ιστοσελίδα.','Contact button link for websites.','💬'],
['education','ects-average','Μέσος όρος με ECTS','ECTS average','Σταθμισμένος μέσος όρος σχολής.','Weighted university average.','🎓'],
['education','study-plan','Πλάνο διαβάσματος','Study planner','Σελίδες ανά ημέρα ως την εξέταση.','Pages per day until the exam.','🗓️'],
['business','quote-builder','Προσφορά με ΦΠΑ','Quote builder','Πρόχειρη προσφορά με σύνολα και ΦΠΑ.','Draft quote with totals and VAT.','📄'],
['business','loan','Δόση δανείου','Loan payment','Μηνιαία δόση και συνολικοί τόκοι.','Monthly payment and total interest.','🏦'],
['webdev','slugify','Ελληνικά σε URL slug','URL slug maker','Καθαρό slug από ελληνικό τίτλο.','Clean slug from a title.','🔗'],
['webdev','meta-tags','Meta tags SEO','Meta tag generator','Title, description και Open Graph.','Title, description and Open Graph.','🏷️'],
['webdev','json-formatter','Μορφοποίηση JSON','JSON formatter','Έλεγχος και μορφοποίηση JSON.','Validate and format JSON.','{ }'],
['webdev','contrast','Έλεγχος αντίθεσης','Contrast checker','Έλεγχος χρωμάτων κατά WCAG.','Check colours against WCAG.','🎨'],
['webdev','password','Γεννήτρια κωδικών','Password generator','Ισχυροί τυχαίοι κωδικοί.','Strong random passwords.','🔐'],
['webdev','px-rem','Μετατροπή px σε rem','px to rem','Μετατροπή μονάδων CSS.','Convert CSS units.','📏']];
$q=$db->prepare("INSERT IGNORE INTO tools(category_id,slug,name_el,name_en,description_el,description_en,icon,tool_type) SELECT id,?,?,?,?,?,?,? FROM categories WHERE slug=?");
foreach($new as [$c,$s,$el,$en,$del,$den,$i]) $q->execute([$s,$el,$en,$del,$den,$i,$s,$c]);
$db->exec("DELETE FROM tools WHERE slug IN('afm-check','iban-check','withholding','doc-reminder')");
$db->exec("DELETE FROM categories WHERE slug='accounting'");
echo 'OK. <a href="../index.php">SKILLKIT</a>';
