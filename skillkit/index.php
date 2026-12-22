<?php
require_once __DIR__.'/includes/functions.php';
try {
  $categories=db()->query("SELECT c.*,COUNT(t.id) AS tool_count FROM categories c LEFT JOIN tools t ON t.category_id=c.id AND t.is_active=1 GROUP BY c.id ORDER BY c.id")->fetchAll();
  $tools=db()->query("SELECT t.*,c.slug AS category_slug,c.name_el AS category_el,c.name_en AS category_en FROM tools t LEFT JOIN categories c ON c.id=t.category_id WHERE t.is_active=1 ORDER BY t.id")->fetchAll();
} catch(Throwable $e) { header('Location: setup.php'); exit; }
$pageTitle='The right tool for every task'; require __DIR__.'/includes/header.php';
$featuredTools = array_slice($tools, 0, 4);
?>
<section class="hero hero-v2">
  <div class="hero-content">
    <div class="eyebrow"><span class="pulse"></span><?=tr('Η εργαλειοθήκη σου, για κάθε εργασία','YOUR TOOLKIT FOR EVERY TASK')?></div>
    <h1><?=tr('Λιγότερος χρόνος.<br><span>Περισσότερα</span> αποτελέσματα.','Less busywork.<br><span>More</span> done.')?></h1>
    <p class="hero-copy"><?=tr('Πρακτικά εργαλεία για σπουδές, εργασία και καθημερινές ανάγκες. Βρες αυτό που χρειάζεσαι και προχώρα.','Practical tools for study, work and everyday tasks. Find what you need and get moving.')?></p>
    <div class="search-wrap"><span class="search-icon">⌕</span><input id="toolSearch" type="search" placeholder="<?=tr('Τι θέλεις να κάνεις σήμερα;','What do you need to get done?')?>" aria-label="<?=tr('Αναζήτηση εργαλείων','Search tools')?>"></div>
    <div class="hero-actions"><a class="hero-primary" href="#tools"><?=tr('Εξερεύνηση εργαλείων','Explore tools')?> <span>↘</span></a><a class="text-link" href="kit.php"><?=tr('Πακέτο επιχείρησης','Business kit')?> ↗</a><span class="hero-note">✦ <?=tr('Απλό. Χρήσιμο. Δωρεάν.','Simple. Useful. Free.')?></span></div>
    <div class="hero-proof"><span><b><?=count($tools)?></b> <?=tr('εργαλεία','tools')?></span><i></i><span><b><?=count($categories)?></b> <?=tr('κατηγορίες','categories')?></span><i></i><span><?=tr('Ελληνικά & English','Greek & English')?></span></div>
  </div>
  <div class="hero-art hero-art-v2" aria-hidden="true"><div class="hero-glow"></div><div class="orbit orbit-one"></div><div class="orbit orbit-two"></div><div class="hero-logo">S<span>.</span></div><div class="floating-chip chip-one">✦ <?=tr('ΕΞΥΠΝΑ ΕΡΓΑΛΕΙΑ','SMART TOOLS')?></div><div class="floating-chip chip-two">✓ <?=tr('ΕΤΟΙΜΟ ΓΙΑ ΧΡΗΣΗ','READY TO USE')?></div><div class="art-caption">TOOLS THAT<br><b>GET THINGS DONE.</b></div></div>
</section>

<section class="category-section category-v2" id="categories">
  <div class="section-top"><div><span class="section-kicker">EXPLORE</span><h2><?=tr('Βρες το πεδίο σου','Find your category')?></h2><p><?=tr('Ξεκίνα από την κατηγορία που σε ενδιαφέρει.','Start with the area you care about.')?></p></div><a class="text-link" href="#tools"><?=tr('Όλα τα εργαλεία','All tools')?> ↗</a></div>
  <div class="category-grid">
    <?php foreach($categories as $c): ?>
      <button class="category-tile" type="button" data-filter="<?=h($c['slug'])?>">
        <span class="category-symbol"><?=['education'=>'🎓','business'=>'💼','engineering'=>'📐','productivity'=>'⚡','marketing'=>'📣','webdev'=>'💻','accounting'=>'🧮'][$c['slug']]??'✳'?></span>
        <span class="category-name"><?=h(lang()==='el'?$c['name_el']:$c['name_en'])?></span>
        <span class="category-count"><?=((int)$c['tool_count'])?> <?=tr('εργαλεία','tools')?> <b>↗</b></span>
      </button>
    <?php endforeach; ?>
  </div>
  <div class="filters"><button class="filter active" data-filter="all"><?=tr('Όλα','All')?></button><?php foreach($categories as $c):?><button class="filter" data-filter="<?=h($c['slug'])?>"><?=h(lang()==='el'?$c['name_el']:$c['name_en'])?></button><?php endforeach;?></div>
</section>

<?php if($featuredTools): ?>
<section class="featured-section">
  <div class="section-top"><div><span class="section-kicker">A GOOD PLACE TO START</span><h2><?=tr('Προτεινόμενα εργαλεία','Handy tools to get started')?></h2><p><?=tr('Μερικές χρήσιμες επιλογές για να ξεκινήσεις.','A few useful picks to help you get started.')?></p></div></div>
  <div class="featured-grid">
    <?php foreach($featuredTools as $tool): ?>
      <a class="featured-card" href="tools/tool.php?slug=<?=urlencode($tool['slug'])?>">
        <span class="featured-icon"><?=h($tool['icon'])?></span>
        <span class="featured-copy"><b><?=h(lang()==='el'?$tool['name_el']:$tool['name_en'])?></b><small><?=h(lang()==='el'?$tool['description_el']:$tool['description_en'])?></small></span>
        <span class="featured-arrow">↗</span>
      </a>
    <?php endforeach; ?>
  </div>
</section>
<?php endif; ?>

<section class="tools-section tools-v2" id="tools">
  <div class="section-top"><div><span class="section-kicker">THE TOOLBOX</span><h2><?=tr('Όλα τα εργαλεία','All tools')?></h2><p><?=tr('Μικρά εργαλεία που κάνουν τη δουλειά πιο εύκολη.','Small tools that make work a little easier.')?></p></div><span class="tool-count"><?=count($tools)?> <?=tr('ΕΡΓΑΛΕΙΑ','TOOLS')?></span></div>
  <div class="tool-grid" id="toolGrid">
    <?php foreach($tools as $tool): ?>
      <article class="tool-card tool-card-v2" data-category="<?=h($tool['category_slug'])?>" data-search="<?=h(mb_strtolower($tool['name_el'].' '.$tool['name_en'].' '.$tool['description_el'].' '.$tool['description_en']))?>">
        <div class="tool-card-top"><span class="tool-icon"><?=h($tool['icon'])?></span><span class="tool-status status-live">● <?=tr('ΔΙΑΘΕΣΙΜΟ','AVAILABLE')?></span></div>
        <h3><?=h(lang()==='el'?$tool['name_el']:$tool['name_en'])?></h3><p><?=h(lang()==='el'?$tool['description_el']:$tool['description_en'])?></p>
        <a class="tool-link" href="tools/tool.php?slug=<?=urlencode($tool['slug'])?>"><?=tr('Άνοιγμα εργαλείου','Open tool')?> <span>↗</span></a>
      </article>
    <?php endforeach; ?>
  </div>
  <p class="empty-state" id="emptyState" hidden><?=tr('Δεν βρέθηκαν εργαλεία. Δοκίμασε άλλη αναζήτηση ή κατηγορία.','No tools found. Try another search or category.')?></p>
</section>

<section class="suggest-section suggest-v2"><div class="suggest-icon">✳</div><div><h2><?=tr('Τι θα ήθελες να προσθέσουμε;','What should we build next?')?></h2><p><?=tr('Οι ιδέες σου βοηθούν το SKILLKIT να γίνεται πιο χρήσιμο.','Your ideas help make SKILLKIT more useful.')?></p></div><a class="suggest-button" href="mailto:hello@skillkit.example?subject=SKILLKIT%20suggestion"><?=tr('Πρότεινε εργαλείο','Suggest a tool')?> ↗</a></section>
<?php require __DIR__.'/includes/footer.php'; ?><script src="assets/js/home.js"></script>
