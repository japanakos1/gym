<?php
require_once __DIR__.'/../includes/functions.php';
$slug=preg_replace('/[^a-z0-9-]/','',strtolower($_GET['slug']??''));
$tool=tool_by_slug($slug);
if(!$tool){http_response_code(404);$pageTitle='Tool not found';require __DIR__.'/../includes/header.php';echo '<main class="tool-page"><h1>404</h1><p>Tool not found.</p><a href="../index.php">Home</a></main>';require __DIR__.'/../includes/footer.php';exit;}
$pageTitle=lang()==='el'?$tool['name_el']:$tool['name_en'];require __DIR__.'/../includes/header.php';
?>
<main class="tool-page"><a class="back-link" href="../index.php#tools">← <?=tr('Επιστροφή στα εργαλεία','Back to tools')?></a><div class="tool-page-heading"><div class="tool-icon"><?=h($tool['icon'])?></div><span class="section-kicker">SKILLKIT TOOL</span><h1><?=h($pageTitle)?></h1><p><?=h(lang()==='el'?$tool['description_el']:$tool['description_en'])?></p></div><section class="tool-workspace"><div class="tool-form" id="toolForm"><div id="toolFields"></div></div><div class="tool-result-panel"><span class="section-kicker"><?=tr('Αποτέλεσμα','Result')?></span><div id="toolResult" class="tool-result-empty"><?=tr('Συμπλήρωσε τα πεδία και πάτησε υπολογισμό.','Fill in the fields and press calculate.')?></div></div></section></main>
<script>window.SKILLKIT_TOOL=<?=json_encode(['slug'=>$tool['slug'],'lang'=>lang()],JSON_UNESCAPED_UNICODE|JSON_HEX_TAG|JSON_HEX_APOS|JSON_HEX_QUOT|JSON_HEX_AMP)?>;</script><script src="../assets/js/tools.js"></script><?php if($slug==='qr-code'):?><script src="https://cdnjs.cloudflare.com/ajax/libs/qrcodejs/1.0.0/qrcode.min.js"></script><?php endif;?><script src="../assets/js/extra.js"></script><script src="../assets/js/download.js"></script>
<?php require __DIR__.'/../includes/footer.php';?>