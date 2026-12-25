<%@ Page Language="vb" ResponseEncoding="utf-8" AutoEventWireup="false" CodeBehind="WebFormDaPrincipal.aspx.vb" Inherits="GestionDocumental_Docuarchi.net.WebFormDaPrincipal" %>
<%@ Register assembly="AjaxControlToolkit" namespace="AjaxControlToolkit" tagprefix="asp" %>
<!DOCTYPE html>

<html xmlns="http://www.w3.org/1999/xhtml">
<head runat="server">
<meta http-equiv="Content-Type" content="text/html; charset=utf-8"/>
<meta name="viewport" content="width=device-width, initial-scale=1"/>
    <title>Docuarchi.net</title>
     <script src="../js/ui/jquery-3.4.1.min.js" type="text/javascript"></script>
     <script src="../js/jquery-ui-1.12.1.custom/jquery-ui.min.js" type="text/javascript"></script>
    <link href="../js/jquery-ui-1.12.1.custom/jquery-ui.min.css" rel="stylesheet" />
    <link href="../ccs/themes/base/jquery.ui.all.css" rel="stylesheet" type="text/css" />
    <script src="../js/sizeimagejquery.js" type="text/javascript"></script> 
    <script src="https://cdnjs.cloudflare.com/ajax/libs/popper.js/1.11.0/umd/popper.min.js" type="text/javascript"></script>
    <link href="../bootstrap/css/bootstrap.min.css" rel="stylesheet" />
    <script src="../bootstrap/js/bootstrap.min.js" type="text/javascript"></script>
    <link href="../Styles/bootra-person.css" rel="stylesheet" />  
    <script src="../js/table_boo/table_boot_config.js?v=20260930-bootstrap-global-collision1" type="text/javascript"></script>
    <script src="../js/java_general/BootstrapTable.js?v=20260930-bootstrap-global-collision1" type="text/javascript"></script>
    <link rel="stylesheet" href="https://cdn.jsdelivr.net/npm/bootstrap-table@1.23.1/dist/bootstrap-table.min.css"/>
    <script src="https://cdn.jsdelivr.net/npm/tableexport.jquery.plugin@1.29.0/tableExport.min.js" type="text/javascript"></script>
    <script src="https://cdn.jsdelivr.net/npm/bootstrap-table@1.23.1/dist/bootstrap-table.min.js" type="text/javascript"></script>
    <script src="https://cdn.jsdelivr.net/npm/bootstrap-table@1.23.1/dist/bootstrap-table-locale-all.min.js" type="text/javascript"></script>
    <!-- Cargar primero la librería XLSX -->
    <script src="https://cdnjs.cloudflare.com/ajax/libs/xlsx/0.17.1/xlsx.full.min.js" type="text/javascript"></script>
    <link href="https://fonts.googleapis.com/css2?family=Roboto:wght@400;500&display=swap" rel="stylesheet"/>

    <!-- Luego, carga el script de exportación de bootstrap-table -->
    <script src="https://cdn.jsdelivr.net/npm/bootstrap-table@1.23.1/dist/extensions/export/bootstrap-table-export.min.js" type="text/javascript"></script>
    <link href="../Styles/styleMenu.css" rel="stylesheet" type="text/css" /> 
    <link href="../Styles/Aplicaction.css" rel="stylesheet" />
    <script src="../js/validate_campos.js" type="text/javascript"></script>
    <script src="../js/java_general/general_config.js" type="text/javascript"></script>
    <link href="../js/jquery.contextMenu.css" rel="stylesheet" type="text/css" />
    <script src="../js/java_general/general_control_java.js"></script>
    <script src="../js/java_general/general_code_java.js"></script>
    <link href="../Styles/Menu3.css" rel="stylesheet" />
    <link href="../Styles/tabs.css" rel="stylesheet" />    
    <script src="../js/java_general/JSReplaceScanFile.js" type="text/javascript"></script>
    <script src="../js/jquery.contextMenu.js" type="text/javascript"></script>
    <script src="../js/java_general/GredviewControl.js" type="text/javascript"></script>
    <script src="../generic_control/FileUploadHandler.js" type="text/javascript"></script>
    <script src="../js/java_general/ASMXClient.js" type="text/javascript"></script>
    <script src="../js/java_general/JSProgresBar.js" type="text/javascript"></script>
    <script src="../js/versiondocumento/gestion_version_documento.js?v=20261218-doc135-versions1"></script>
    <script src="../js/Docuarchi/JSOptionConsultaGabinete.js?v=20261219-doc135-prefix1"></script>
    <script src="../js/Docuarchi/JSIndiceGabinete.js?v=20261217-doc135-5"></script>
    <link href="../generic_control/UploadFile.css" rel="stylesheet" />
    <link href="../Awesome/css/fontawesome.css" rel="stylesheet" />
    <link href="../Awesome/css/brands.css" rel="stylesheet" />
    <link href="../Awesome/css/solid.css" rel="stylesheet" />
    <script  src="../Awesome/js/all.js" type="text/javascript"></script>
    <script  src="../Awesome/js/brands.js" type="text/javascript"></script>
    <script  src="../Awesome/js/solid.js" type="text/javascript"></script>
    <script src="../Awesome/js/fontawesome.js" type="text/javascript"></script>
    <script src="../js/Docuarchi/consulta-gabinete-state.js?v=20261218-doc135-dates1"></script>
    <script src="../js/Docuarchi/consulta-gabinete-client.js?v=20261224-doc137-1"></script>
    <script src="../js/Docuarchi/consulta-gabinete-table.js?v=20261219-doc135-layout1"></script>
    <script src="../js/Docuarchi/consulta-gabinete-detail.js?v=20261218-doc135-dates1"></script>
    <script src="../js/Docuarchi/WebFormDaPrincipal.js?v=20261219-doc135-listbox1"></script>
    <style type="text/css">
        #modal_option_search_gabinete .modal-dialog { width:calc(100% - 2rem) !important; max-width:1100px !important; height:auto !important; min-height:0 !important; margin:1rem auto; }
        #modal_option_search_gabinete .modal-content-fullscreen { width:100%; height:auto !important; max-height:calc(var(--doc135-visible-height,100vh) - 2rem); display:flex; flex-direction:column; border:1px solid #dbe3ed; border-radius:14px; background:#fff; box-shadow:0 16px 48px #17324d24; }
        #modal_option_search_gabinete .modal-header { flex-shrink:0; padding:20px 24px; border-bottom:1px solid #e6edf4; }
        #modal_option_search_gabinete .modal-header h4 { margin:0; color:#18324d; font-size:1.2rem; font-weight:600; }
        #modal_option_search_gabinete .doc135-search-intro { margin:5px 0 0; font-size:.86rem; color:#64748b; }
        #modal_option_search_gabinete .modal-body { padding:20px 24px; max-height:none !important; flex:1 1 auto; min-height:0; overflow:auto; }
        #modal_option_search_gabinete .doc135-advanced-grid { display:grid; grid-template-columns:repeat(2,minmax(0,1fr)); gap:16px; }
        #modal_option_search_gabinete .doc135-filter-card { padding:14px; background:#f8fafc; border:1px solid #e2e8f0; border-radius:10px; min-width:0; }
        #modal_option_search_gabinete .doc135-filter-heading { display:flex; align-items:center; justify-content:space-between; gap:12px; margin-bottom:10px; }
        #modal_option_search_gabinete .doc135-filter-heading label { margin:0; font-size:.88rem; font-weight:600; color:#334155; }
        #modal_option_search_gabinete .doc135-filter-operator { padding:4px 6px; max-width:140px; min-height:32px; background:#fff; color:#475569; border:1px solid #cbd5e1; border-radius:6px; font-size:.8rem; }
        #modal_option_search_gabinete .doc135-filter-values { display:grid; grid-template-columns:minmax(0,1fr); gap:10px; }
        #modal_option_search_gabinete .doc135-filter-range { grid-template-columns:repeat(2,minmax(0,1fr)); }
        #modal_option_search_gabinete .doc135-filter-value { position:relative; min-width:0; }
        #modal_option_search_gabinete .doc135-filter-value[hidden] { display:none; }
        #modal_option_search_gabinete .form-control { width:100%; min-height:42px; border:1px solid #cbd5e1; border-radius:7px; background:#fff; font-size:.9rem; color:#1e293b; }
        #modal_option_search_gabinete textarea.form-control { height:42px; min-height:42px; resize:vertical; }
        #modal_option_search_gabinete .form-control:focus { border-color:#3276cc; box-shadow:0 0 0 3px #3276cc1f; }
        #modal_option_search_gabinete .doc135-suggestion-status { display:block; min-height:17px; margin-top:5px; font-size:.74rem; line-height:1.35; color:#64748b; }
        #modal_option_search_gabinete .doc135-suggestion-panel { position:absolute; top:46px; left:0; right:0; z-index:100100; max-height:220px; overflow:auto; border:1px solid #b9ccdf; border-radius:8px; background:#fff; box-shadow:0 8px 20px #17324d26; }
        #modal_option_search_gabinete .doc135-suggestion-panel[hidden] { display:none; }
        #modal_option_search_gabinete .doc135-suggestion-option { padding:9px 12px; font-size:.88rem; line-height:1.4; color:#1e293b; cursor:pointer; overflow-wrap:anywhere; }
        #modal_option_search_gabinete .doc135-suggestion-option:hover, #modal_option_search_gabinete .doc135-suggestion-option[aria-selected=true] { color:#174b8b; background:#eaf2fc; }
        #modal_option_search_gabinete .modal-footer { padding:14px 24px; border-top:1px solid #e6edf4; }
        #modal_option_search_gabinete #contenido_controles_buton_consulta { display:flex; align-items:center; gap:10px; width:100%; }
        #modal_option_search_gabinete #contenido_controles_buton_consulta input[value=Cerrar] { margin-right:auto !important; }
        #modal_option_search_gabinete .modal-footer { flex-shrink:0; }
        #modal_option_search_gabinete .modal-footer .btn { min-height:40px; border-radius:7px; padding:8px 16px; font-size:.9rem; }
        @media (max-width:767px) { #modal_option_search_gabinete .doc135-advanced-grid { grid-template-columns:minmax(0,1fr); } #modal_option_search_gabinete .modal-header, #modal_option_search_gabinete .modal-body, #modal_option_search_gabinete .modal-footer { padding-left:14px; padding-right:14px; } }
        #consulta_gabinete { z-index:100050; background:#f4f7fb !important; color:#20334a; font-family:"Segoe UI",Arial,sans-serif; }
        #consulta_gabinete.show, #doc135_detail.show, #modal_option_search_gabinete.show, #modal_visor_migracion_documento.show { opacity:1; }
        #consulta_gabinete .modal-dialog { margin:0; width:100%; max-width:none; height:100vh; height:100dvh; height:var(--doc135-visible-height,100dvh) !important; transform:none; }
        #consulta_gabinete .modal-content-fullscreen { height:100% !important; min-width:0; border:0; border-radius:0; background:#f4f7fb; overflow:hidden; }
        #consulta_gabinete .doc135-query-heading { display:flex; align-items:center; justify-content:space-between; gap:16px; flex-shrink:0; padding:22px 28px 18px; }
        #consulta_gabinete .doc135-breadcrumb { font-size:12px; color:#617186; margin-bottom:7px; }
        #consulta_gabinete h1 { margin:0 0 6px; font-size:26px; font-weight:650; letter-spacing:-.5px; }
        #consulta_gabinete .doc135-query-heading p { margin:0; color:#617186; font-size:13px; }
        #consulta_gabinete .doc135-heading-actions { display:flex; gap:8px; align-items:center; flex-wrap:wrap; justify-content:flex-end; }
        #consulta_gabinete .doc135-heading-actions .navbar-icon { display:inline-flex; position:static; width:auto; height:auto; gap:5px; background:white; transform:none; }
        #consulta_gabinete #svg-icon { width:22px; height:22px; }
        #consulta_gabinete .doc135-close-query { font-size:24px; line-height:1; padding:7px 12px; }
        #consulta_gabinete .btn { border-radius:7px; min-height:38px; font-size:12px; border:1px solid #dce4ed; background:white; color:#294c75; }
        #consulta_gabinete .btn-primary { background:#1d5eaa; border-color:#1d5eaa; color:white; }
        #consulta_gabinete .btn:disabled { opacity:.45; }
        #consulta_gabinete .btn:focus-visible, #consulta_gabinete input:focus-visible, #consulta_gabinete select:focus-visible, #doc135_detail button:focus-visible { outline:3px solid #8bb6eb; outline-offset:2px; }
        #consulta_gabinete .doc135-consulta-body { display:flex; flex-direction:column; gap:18px; flex:1; min-height:0; padding:0 28px 20px; overflow:auto; }
        #consulta_gabinete .doc135-query-panel { flex-shrink:0; border:1px solid #dce4ed; border-radius:12px; background:white; padding:18px 20px; }
        #consulta_gabinete .doc135-query-panel h2, #consulta_gabinete .doc135-results-heading h2 { font-size:15px; font-weight:650; margin:0 0 16px; }
        #consulta_gabinete #tool_bar_version_document { padding-top:12px; padding-bottom:12px; }
        #consulta_gabinete .doc135-search-heading { display:flex; align-items:center; justify-content:space-between; gap:8px; }
        #consulta_gabinete .doc135-search-heading h2 { margin:0; }
        #consulta_gabinete #doc135_search_controls { margin-top:8px; }
        #consulta_gabinete #doc135_search_controls[hidden] { display:none; }
        #consulta_gabinete .doc135-search-collapsed .doc135-criteria { margin-top:8px; padding-top:8px; }
        #consulta_gabinete .doc135-search-value { position:relative; }
        #consulta_gabinete .doc135-suggestion-panel { position:absolute; left:0; right:0; z-index:20; overflow:auto; border:1px solid #b9ccdf; border-radius:8px; background:#fff; box-shadow:0 8px 20px #17324d26; }
        #consulta_gabinete .doc135-suggestion-panel[hidden] { display:none; }
        #consulta_gabinete .doc135-suggestion-option { padding:9px 12px; font-size:13px; line-height:1.4; color:#1e293b; cursor:pointer; overflow-wrap:anywhere; }
        #consulta_gabinete .doc135-suggestion-option:hover, #consulta_gabinete .doc135-suggestion-option[aria-selected=true] { color:#174b8b; background:#eaf2fc; }
        #consulta_gabinete .doc135-suggestion-status { display:block; min-height:17px; margin-top:5px; font-size:12px; line-height:1.4; color:#465a71; overflow-wrap:anywhere; }
        #consulta_gabinete .doc135-suggestion-status[hidden], #modal_option_search_gabinete .doc135-suggestion-status[hidden] { display:none; }
        #modal_version_document.doc135-versions .modal-dialog { width:calc(100% - 2rem); max-width:1280px; height:auto; margin:1rem auto; transform:none; transition:none; }
        #modal_version_document.doc135-versions .modal-content-fullscreen { width:100%; height:auto !important; max-height:calc(var(--doc135-visible-height,100vh) - 2rem); display:flex; flex-direction:column; background:white; border:1px solid #dbe3ed; border-radius:12px; overflow:hidden; }
        #modal_version_document.doc135-versions[data-doc135-version-phase="ready"] .modal-content-fullscreen { height:calc(var(--doc135-visible-height,100vh) - 2rem) !important; }
        #modal_version_document.doc135-versions .modal-header { flex-shrink:0; align-items:center; padding:12px 18px; }
        #modal_version_document.doc135-versions .modal-title { overflow-wrap:anywhere; }
        #modal_version_document.doc135-versions .modal-header .close { padding:12px; margin:-8px -8px -8px 8px; }
        #modal_version_document.doc135-versions #modal_verson_dcoument_full_screen > .modal-body-fullscreen { display:flex; flex:1; flex-direction:column; min-height:0; overflow:auto; height:auto !important; }
        #modal_version_document.doc135-versions #doc135_versions_status { flex-shrink:0; margin:12px 18px; font-size:14px; line-height:1.5; overflow-wrap:anywhere; }
        #modal_version_document.doc135-versions #tool_bar_version_document { flex-shrink:0; width:auto; margin:0; padding:0 8px; }
        #modal_version_document.doc135-versions .modal-body-fullscreen > .row-body-fullscreen { display:grid; grid-template-columns:minmax(240px,35%) minmax(0,1fr); flex:1; min-height:240px; margin:0 16px 12px; }
        #modal_version_document.doc135-versions .row-body-fullscreen > .col-4, #modal_version_document.doc135-versions .row-body-fullscreen > .col-8 { max-width:none; width:auto; min-height:0; padding:0 !important; overflow:hidden; }
        #modal_version_document.doc135-versions #content_tabl_lista_version_documento, #modal_version_document.doc135-versions #content_view_version_documento { height:100% !important; min-height:0; position:relative; }
        #modal_version_document.doc135-versions #content_view_version_documento { border:1px solid #dce4ed; }
        #modal_version_document.doc135-versions .doc135-version-preview-hint { position:absolute; top:12px; left:12px; right:12px; color:#617186; pointer-events:none; }
        #modal_version_document.doc135-versions #footer_modal_version_document .modal-footer { padding:8px 18px; border-top:1px solid #edf1f6; }
        #modal_version_document.doc135-versions #h_title_gabinete_image { font-size:12px; margin:0; overflow-wrap:anywhere; }
        #modal_version_document.doc135-versions [hidden] { display:none !important; }
        @media(max-width:680px) { #modal_version_document.doc135-versions .modal-dialog { width:calc(100% - 1rem); margin:.5rem auto; } #modal_version_document.doc135-versions .modal-body-fullscreen > .row-body-fullscreen { grid-template-columns:1fr; grid-template-rows:minmax(130px,40%) minmax(160px,1fr); min-height:310px; } }
        #consulta_gabinete .doc135-query-fields { display:grid; grid-template-columns:minmax(150px,1fr) minmax(135px,.8fr) minmax(180px,2fr) auto; gap:12px; align-items:start; }
        #consulta_gabinete .doc135-query-fields > div { min-width:0; }
        #consulta_gabinete label { color:#465a71; font-size:12px; font-weight:600; margin:0 0 7px; }
        #consulta_gabinete .doc135-query-fields .form-control { min-width:0; width:100%; height:42px; border-radius:7px; border:1px solid #c4d0de; font-size:13px; color:#20334a; }
        #consulta_gabinete .search-input { padding:8px 12px; }
        #consulta_gabinete #BtnsearchgabineteGeneral { height:42px; padding:8px 18px; margin-top:25px; }
        #consulta_gabinete #doc135_query_hint { margin:12px 0 0; font-size:12px; color:#617186; line-height:1.5; }
        #consulta_gabinete .doc135-results { display:flex; flex-direction:column; flex:1 0 350px; min-height:350px; min-width:0; border:1px solid #dce4ed; border-radius:12px; background:white; overflow:hidden; }
        #consulta_gabinete .doc135-results-heading { display:flex; flex-shrink:0; align-items:center; justify-content:space-between; gap:12px; padding:14px 18px; border-bottom:1px solid #dce4ed; }
        #consulta_gabinete .doc135-results-heading > div:first-child { display:flex; align-items:center; gap:10px; flex-wrap:wrap; }
        #consulta_gabinete .doc135-results-heading h2 { margin:0; }
        #consulta_gabinete #doc135_result_count { font-size:12px; color:#617186; }
        #consulta_gabinete .doc135-result-actions { display:flex; gap:7px; align-items:center; }
        #consulta_gabinete .dropdown-menu { border:1px solid #cfdbe8; border-radius:8px; box-shadow:0 8px 24px #18324b20; font-size:12px; }
        #consulta_gabinete .dropdown-item { padding:10px 14px; }
        #consulta_gabinete .doc135-selection { display:flex; align-items:center; gap:10px; padding:8px 18px; font-size:12px; background:#edf4fc; border-bottom:1px solid #d6e6f9; }
        #consulta_gabinete .doc135-selection[hidden] { display:none; }
        #consulta_gabinete .doc135-selection .btn { min-height:30px; padding:3px 8px; }
        #consulta_gabinete .doc135-mobile-order { display:none; }
        #consulta_gabinete .doc135-table-host { flex:1; min-height:0; min-width:0; overflow:hidden; }
        #consulta_gabinete .bootstrap-table { height:100%; min-width:0; }
        #consulta_gabinete .fixed-table-body { overscroll-behavior:contain; }
        #consulta_gabinete .fixed-table-container { border:0; }
        #consulta_gabinete .fixed-table-container table { font-size:12px; color:#20334a; }
        #consulta_gabinete .fixed-table-container table th { background:#f7f9fc; color:#536780; border-left:0; border-right:0; font-size:11px; vertical-align:middle; }
        #consulta_gabinete .fixed-table-container table td { border-left:0; border-right:0; border-color:#eaf0f5; padding:12px; vertical-align:middle; }
        #consulta_gabinete .fixed-table-container table tbody tr:hover { background:#f7faff; }
        #consulta_gabinete .fixed-table-container table .selected { background:#edf4fc; }
        #consulta_gabinete .doc135-row-actions { display:flex; align-items:center; gap:3px; white-space:nowrap; }
        #consulta_gabinete .doc135-row-actions .btn { border:0; min-height:34px; font-size:11px; padding:6px 8px; background:transparent; }
        #consulta_gabinete .doc135-more { font-size:22px !important; line-height:1; min-width:32px; }
        #consulta_gabinete .doc135-pager { display:flex; flex-shrink:0; justify-content:space-between; align-items:center; flex-wrap:wrap; gap:12px; padding:12px 18px; border-top:1px solid #dce4ed; }
        #consulta_gabinete .doc135-page-size { display:flex; align-items:center; gap:9px; }
        #consulta_gabinete .doc135-page-size label { margin:0; font-weight:400; }
        #consulta_gabinete #doc135_page_size { width:74px; height:36px; font-size:12px; }
        #consulta_gabinete .doc135-pager nav { display:flex; gap:6px; }
        #consulta_gabinete #doc135_status { flex-shrink:0; padding:10px 18px; font-size:12px; line-height:1.5; border-top:1px solid #edf1f6; background:#fafcfe; color:#617186; min-height:38px; max-height:96px; overflow:auto; }
        #consulta_gabinete .doc135-row-menu { z-index:100060; position:fixed !important; transform:none !important; left:var(--doc135-menu-left,auto) !important; top:var(--doc135-menu-top,auto) !important; right:auto !important; bottom:auto !important; }
        #doc135_detail { z-index:100062; background:rgba(21,39,61,.38); color:#20334a; }
        #doc135_detail .modal-dialog { width:calc(100% - 32px); max-width:840px; margin:24px auto; transform:none; transition:none; }
        #doc135_detail .modal-content { border:1px solid #d2dce7; border-radius:12px; max-height:calc(100vh - 48px); max-height:calc(var(--doc135-visible-height,100dvh) - 48px); overflow:hidden; background:white; box-shadow:0 24px 80px #14294240; }
        #doc135_detail .modal-header { flex-shrink:0; padding:20px 24px; align-items:flex-start; }
        #doc135_detail .modal-title { font-size:18px; line-height:1.5; }
        #doc135_detail .modal-body { overflow:auto; min-height:0; padding:10px 24px 20px; }
        #doc135_detail .modal-footer { flex-shrink:0; padding:12px 24px; }
        #doc135_detail table { width:100%; margin:0; border:0; }
        #doc135_detail tbody { display:grid; grid-template-columns:repeat(2,minmax(0,1fr)); gap:0 24px; }
        #doc135_detail tr { display:flex; flex-direction:column; padding:14px 0; border-bottom:1px solid #edf1f6; min-width:0; }
        #doc135_detail th { font-size:12px; font-weight:400; color:#617186; background:white; }
        #doc135_detail td { font-size:14px; line-height:1.6; overflow-wrap:anywhere; color:#20334a; }
        #doc135_detail th, #doc135_detail td { border:0; padding:0; text-align:left; }
        #doc135_detail th { padding-bottom:6px; }
        #doc135_detail .btn, #doc135_detail .close { min-height:40px; min-width:40px; }
        #modal_option_search_gabinete { background:rgba(21,39,61,.38) !important; }
        #modal_visor_migracion_documento { z-index:100060; }
        #parent_workflow #div_gabinetes { min-width:190px; max-width:100%; }
        @media (max-width:1000px) { #consulta_gabinete .doc135-query-fields { grid-template-columns:1fr 1fr; } #consulta_gabinete .doc135-search-value { grid-column:1/-1; } #consulta_gabinete #BtnsearchgabineteGeneral { grid-column:1/-1; margin-top:0; } }
        @media (max-width:680px) {
            #consulta_gabinete .doc135-query-heading { padding:16px 14px; gap:8px; align-items:flex-start; }
            #consulta_gabinete h1 { font-size:23px; }
            #consulta_gabinete .doc135-query-heading p { font-size:12px; max-width:200px; }
            #consulta_gabinete .doc135-heading-actions { flex-wrap:nowrap; gap:4px; }
            #consulta_gabinete .doc135-heading-actions .btn { min-width:36px; min-height:40px; padding:6px 8px; }
            #consulta_gabinete .doc135-heading-actions span { display:none; }
            #consulta_gabinete .doc135-consulta-body { padding:0 12px 14px; gap:14px; }
            #consulta_gabinete .doc135-query-panel { padding:15px 14px; }
            #consulta_gabinete .doc135-results { flex-basis:540px; min-height:540px; }
            #consulta_gabinete .doc135-results-heading { padding:13px; align-items:flex-start; flex-direction:column; }
            #consulta_gabinete .doc135-result-actions { width:100%; justify-content:flex-end; }
            #consulta_gabinete .doc135-results-heading > div:first-child { width:100%; justify-content:space-between; }
            #consulta_gabinete .doc135-mobile-order { display:flex; align-items:center; gap:7px; padding:10px 12px; border-bottom:1px solid #dce4ed; }
            #consulta_gabinete .doc135-mobile-order label { margin:0; white-space:nowrap; font-size:11px; }
            #consulta_gabinete .doc135-mobile-order select { flex:1; min-width:0; width:0; height:36px; padding:5px; font-size:11px; }
            #consulta_gabinete .card-views { padding:8px 2px; }
            #consulta_gabinete .card-view { display:flex; gap:12px; padding:5px 0; text-align:left; }
            #consulta_gabinete .card-view .title { min-width:0; flex:0 0 38%; font-size:11px; color:#617186; white-space:normal; overflow-wrap:anywhere; }
            #consulta_gabinete .card-view .value { min-width:0; flex:1; white-space:normal; overflow-wrap:anywhere; }
            #consulta_gabinete .card-view .doc135-row-actions { flex-wrap:wrap; }
            #consulta_gabinete .doc135-pager { padding:12px; }
            #consulta_gabinete .doc135-page-size { width:100%; justify-content:space-between; }
            #consulta_gabinete .doc135-pager nav { width:100%; justify-content:space-between; }
            #consulta_gabinete .doc135-selection { padding:8px 12px; flex-wrap:wrap; gap:7px; }
            #doc135_detail .modal-dialog { width:calc(100% - 16px); margin:10px auto; }
            #doc135_detail .modal-content { max-height:calc(100vh - 20px); max-height:calc(var(--doc135-visible-height,100dvh) - 20px); }
            #doc135_detail tbody { grid-template-columns:minmax(0,1fr); }
            #doc135_detail .modal-header, #doc135_detail .modal-footer { padding:14px 17px; }
            #doc135_detail .modal-body { padding:4px 17px 17px; }
            #parent_workflow #div_gabinetes { float:none !important; width:100% !important; height:auto !important; }
            #parent_workflow #div_carpetas { width:100% !important; float:none !important; }
        }
        @media (max-width:480px) { #modal_option_search_gabinete #contenido_controles_buton_consulta { flex-wrap:wrap; } #modal_option_search_gabinete .modal-footer .btn { font-size:12px; padding:7px 10px; } }
        #consulta_gabinete .doc135-criteria { display:flex; gap:8px; align-items:center; flex-wrap:wrap; border-top:1px solid #edf1f6; margin-top:14px; padding-top:12px; color:#617186; font-size:12px; }
        #consulta_gabinete .doc135-criteria[hidden] { display:none; }
        #consulta_gabinete #doc135_criteria_value { padding:5px 9px; background:#f1f5fa; border:1px solid #e0e7f0; border-radius:6px; max-width:100%; overflow-wrap:anywhere; }
        #consulta_gabinete .doc135-mobile-select { display:none; }
        @media (max-width:680px) { #consulta_gabinete .doc135-mobile-select { display:block; padding:9px 12px; border-bottom:1px solid #dce4ed; background:#f7f9fc; } #consulta_gabinete .doc135-mobile-select label { display:flex; gap:8px; align-items:center; margin:0; font-size:11px; font-weight:400; } #consulta_gabinete #doc135_select_page { width:18px; height:18px; } }
        #modal_option_search_gabinete.doc135-short-viewport .modal-header, #modal_option_search_gabinete.doc135-short-viewport .modal-body, #modal_option_search_gabinete.doc135-short-viewport .modal-footer { padding:8px 14px; }
        #modal_option_search_gabinete.doc135-short-viewport .modal-header h4 { font-size:1rem; }
        #modal_option_search_gabinete.doc135-short-viewport .doc135-search-intro { font-size:12px; line-height:1.2; margin-top:3px; }
    </style>
<script data-docuarchi-session="true" data-refresh-url="../workflow/refresh_session.ashx" data-login-url="../gestor.aspx" data-app-root="../" src="../js/workflow/session-workflow.js?v=20261224-doc137-1"></script>
</head>
<body  style="padding:0px 0px 0px 0px; margin:0px 0px 0px 0px">
    <form id="form1" runat="server" style=" margin-top:0px" >
        <asp:ScriptManager ID="ScriptManager1" runat="server">
        </asp:ScriptManager>
          <script accesskey="javascript" type="text/javascript">
              Sys.WebForms.PageRequestManager.getInstance().add_initializeRequest(InitializeRequest);
              Sys.Application.add_load(ApplicationLoadHandler)
              var elment_postbak;
              function ApplicationLoadHandler(sender, args) {
                  var manager = Sys.WebForms.PageRequestManager.getInstance();
                  manager.remove_endRequest(CheckStatus);
                  manager.add_endRequest(CheckStatus);
              }
              function InitializeRequest(sender, args) {
                  elment_postbak = args.get_postBackElement();
                  posicion_update_pogres('progres_bar');
              }
              function CheckStatus(sender, args) {
                  try {
                      auto_zise_docuarchi();
                      if (elment_postbak && elment_postbak.id == "ButtonConsultar") {
                          auto_zise_popup_consulta();
                      }
                  }
                  catch (err) {
                      alert(err.message + " Funcion CheckStatus");
                  } finally {
                      elment_postbak = null;
                      progres_hiden('progres_bar');
                  }
              }

            </script>
        <div id="parent_workflow">
        <div id="menu_tulbar" style="height:5%; margin-top:0px" class="modal_content_back_inferior_superior">

        </div>
         <div id="bar_herramineta" style="height:5%" class="modal_content_back_inferior_superior">

        </div>
         <div id="area_trabjo" style="height:89%; background-color:white">
             <div id="error_content_general_docuarchi" style="position: relative; width: 100%"></div>
             <div id="div_gabinetes" style="float: left; background-color: white; width: 15%; height: 95%; border-style: ridge; border-bottom-width: 0.5px; border-left-width: 1px; border-right-width: 1px; border-top-width: 1px" class="p-1">
                 <div id="Panel_gabinetes" style="text-align: center">
                     <span id="Label_gabinetes" style="text-align: center" class="h6 mt-2">Gabinetes</span>
                     <br />
                     <select style="color: black; float: left" id="DropDownList_gabinetes" class="form-select form-control w-100">
                         <option></option>
                     </select>

                     <br />
                     <br />
                     <input id="btnSearhGabinete" type="button" value="Consultar" class="btn  btn-primary " />

                 </div>

             </div>
             <div id="div_carpetas" style="float:right;  background-color:white; width:84.5%; height:95%">

             </div>
             <div id="tol_pie" style=" float:right;   width:100%; height:5%" class="modal_content_back_inferior_superior">
                 <asp:Label ID="Label_estado" runat="server" Text=""></asp:Label>
             </div>
        </div>
        </div>
        <div class="modal fade modal_opacity" id="consulta_gabinete" role="dialog" aria-labelledby="label_titel_consulta" tabindex="-1" data-backdrop="false">
            <div class="modal-dialog modal-fullscreen-sm-down">
                <div class="modal-content-fullscreen modal-content-fullscreen-no-border">
                    <header id="header_consulta_gabinete" class="doc135-query-heading">
                        <div><div class="doc135-breadcrumb">Gabinetes / <span id="gabinet_title"></span></div><h1 id="label_titel_consulta">Documentos</h1><p>Consulta y gestiona los documentos de tu gabinete.</p></div>
                        <div class="doc135-heading-actions">
                            <button id="b_opcion_busqueda" title="Búsqueda avanzada" class="btn btn-light" type="button"><i aria-hidden="true" class="fas fa-search-plus"></i><span> Búsqueda avanzada</span></button>
                            <button type="button" class="btn btn-light navbar-icon doc135-change-cabinet" data-dismiss="modal" aria-label="Cambiar gabinete" title="Cambiar gabinete"><img id="svg-icon" src="../Docuarchi/imagenes/gabinete_azul.svg" alt="" width="22" height="22"/><span> Cambiar gabinete</span></button>
                            <button type="button" class="btn btn-light doc135-close-query" data-dismiss="modal" aria-label="Cerrar consulta" title="Cerrar consulta">×</button>
                        </div>
                    </header>
                    <div class="doc135-consulta-body">
                        <section id="tool_bar_version_document" class="doc135-query-panel" role="search" aria-label="Buscar documentos">
                            <div class="doc135-search-heading"><h2>Buscar documentos</h2><button type="button" id="doc135_toggle_search" class="btn btn-light" aria-expanded="true" aria-controls="doc135_search_controls" aria-label="Ocultar búsqueda">Ocultar</button></div>
                            <div id="doc135_search_controls">
                            <div class="search-container doc135-query-fields">
                                <div><label for="doc135_search_field">Campo</label><select id="doc135_search_field" class="form-control" aria-describedby="doc135_query_hint"><option value="">Todos los campos</option></select></div>
                                <div><label for="doc135_search_mode">Coincidencia</label><select id="doc135_search_mode" class="form-control"><option value="Contiene">Contiene</option><option value="Exacto" selected="selected">Es igual a</option><option value="Prefijo">Empieza por</option></select></div>
                                <div class="doc135-search-value"><label for="textBox_buequeda_general_gabinete">Valor a buscar</label><input class="form-control search-input" id="textBox_buequeda_general_gabinete" type="search" autocomplete="off" maxlength="256" placeholder="Escribe el valor que deseas consultar…" aria-describedby="doc135_query_hint"/></div>
                                <button type="button" id="BtnsearchgabineteGeneral" class="btn btn-primary"><i aria-hidden="true" class="fas fa-search"></i> Buscar</button>
                            </div>
                            <p id="doc135_query_hint">Para acotar la búsqueda, elige un campo. «Todos los campos» amplía la búsqueda y puede tardar más. Las sugerencias buscan por inicio del campo elegido, desde 4 caracteres. Usa la búsqueda avanzada para combinar campos o consultar rangos.</p>
                            </div>
                            <div id="doc135_criteria" class="doc135-criteria" hidden><span>Consulta aplicada</span><span id="doc135_criteria_value"></span></div>
                        </section>
                        <section id="Contenedorderecho" class="doc135-results" aria-label="Resultados de documentos">
                            <div id="error_content_consulta_gabinete"></div>
                            <div id="contenido_icon_boton_migra" class="d-none"></div>
                            <div class="doc135-results-heading"><div><h2>Resultados</h2><span id="doc135_result_count"></span></div><div id="toolbar" class="doc135-result-actions">
                                <button class="btn btn-light" type="button" id="Button_active_update_index_bacth"><i aria-hidden="true" class="fas fa-info-circle"></i> Índice</button>
                                <button class="btn btn-light text-danger" type="button" id="Button_activa_elimina_registro_documento"><i aria-hidden="true" class="fas fa-trash-alt"></i> Eliminar</button>
                                <div class="dropdown"><button class="btn btn-light dropdown-toggle" type="button" id="doc135_export_options" data-toggle="dropdown" aria-haspopup="true" aria-expanded="false"><i aria-hidden="true" class="fas fa-download"></i> Exportar</button><div class="dropdown-menu dropdown-menu-right" aria-labelledby="doc135_export_options">
                                    <button type="button" class="dropdown-item" id="doc135_export_page">Página actual</button>
                                    <button type="button" class="dropdown-item" id="btn_dow_load_gabonete">Todos los resultados filtrados</button>
                                </div></div>
                            </div></div>
                            <div id="doc135_selection" class="doc135-selection" hidden><strong id="doc135_selection_count"></strong><span>Solo esta página</span><button type="button" id="doc135_clear_selection" class="btn btn-sm">Quitar selección</button></div>
                            <div class="doc135-mobile-order"><label for="doc135_mobile_sort">Ordenar por</label><select id="doc135_mobile_sort" class="form-control"></select><label class="sr-only" for="doc135_mobile_direction">Dirección del orden</label><select id="doc135_mobile_direction" class="form-control"><option value="ASC">Ascendente</option><option value="DESC">Descendente</option></select></div>
                            <div class="doc135-mobile-select"><label for="doc135_select_page"><input type="checkbox" id="doc135_select_page"/> Seleccionar documentos de esta página</label></div>
                            <div id="contenido_table_boot_migracion" tabindex="0" role="region" aria-label="Documentos de la página actual" class="doc135-table-host">
                                <table id="table_consulta_gabinete" data-pagination="false" data-show-export="false" data-show-refresh="false" data-cache="true" data-toggle="table" data-id-field="ID" data-unique-id="ID" data-sortable="true" data-sort-name="ID" data-sort-order="asc" data-click-to-select="true" data-search="false" data-export-excel-file-name="ReporteGabinete" data-locale="es-SP"><thead></thead></table>
                            </div>
                            <div id="doc135_pager" class="doc135-pager"><div class="doc135-page-size"><label for="doc135_page_size">Registros por página</label><select id="doc135_page_size" class="form-control"><option value="50">50</option><option value="100">100</option></select></div><nav aria-label="Páginas de documentos"><button type="button" class="btn btn-light" id="doc135_first">Inicio</button><button type="button" class="btn btn-light" id="doc135_previous">Anterior</button><button type="button" class="btn btn-light" id="doc135_next">Siguiente</button></nav></div>
                            <div id="doc135_status" role="status" aria-live="polite" tabindex="0"></div>
                            <div id="contenido_footer_migracion" class="d-none"><h6 id="state_migracion">Estado</h6></div>
                        </section>
                    </div>
                    <div id="footer_consulta_gabinete" class="d-none"><h6 id="h_title_gabinete_image"></h6></div>
                </div>
            </div>
        </div>

        <!--modal visor migracion documento--->

        <div class="modal fade modal_opacity" id="modal_visor_migracion_documento" role="dialog" data-backdrop="false">
            <div class="modal-dialog modal-fullscreen-sm-down">
                <div class="modal-content-fullscreen modal-content-fullscreen-no-border">
                    <div id="header_modal_visor_migracion_documento" style="width: 100%">
                        <div class="modal-header" style="max-height:50px">
                            <h7 class="modal-title">Visor gabinete</h7>
                            <button type="button" class="close" data-dismiss="modal">&times;</button>
                        </div>
                    </div>      
                    <div class="modal-body-fullscreen" >        
                        <div class="row row-body-fullscreen">                  
                            <div class="col-12 modal-body-fullscreen pl-3">
                                <div class="conten_gred_border" id="content_view_visor_migracion_documento" style="height: 100%">
                                    <iframe id="Iframe_visor_migracion_documento" runat="server"  frameborder="0" width="100%" scrolling="no" height="100%"></iframe>
                                </div>
                            </div>
                        </div>         
                    </div>
                    <div id="error_content_visor_migracion_documento" style="position: relative; width:100%"></div>
                    <div id="footer_modal_visor_migracion_documento" >
                        <div class=" modal-footer" style="max-height:73px">
                            <div class="row row-body-fullscreen">
                                <div class="col-6 justify-content-start">
                                    <h7 style="color: black" id="h_title_gabinete_image_migracion"></h7>
                                </div>
                                <div class="col-6 nav col-md-6">
                                    <div class="nav-item active_">

                                    </div>
                                </div>
                            </div>
                        </div>
                    </div>

                </div>

            </div>
        </div>

        <!--Termina popout visor migracion documento-->
        <div class="modal fade modal_opacity_transparent" style="z-index: 100061" id="modal_option_search_gabinete" aria-labelledby="doc135_advanced_title" role="dialog" tabindex="-1" data-backdrop="false">
            <div class="modal-dialog modal-dialog-centered modal-custom-size-75 modal-50w">
                <div class="modal-content-fullscreen" id="modal_content_load_documento_006">
                    <div class="modal-header" id="modal_header_load_documento_006">
                         <div><h4 id="doc135_advanced_title">Búsqueda avanzada</h4><p class="doc135-search-intro">Estos filtros se aplican solo al pulsar Buscar. Las sugerencias no ejecutan la consulta. Usa Entre cuando necesites un rango.</p></div>
                        <button type="button" class="close" data-dismiss="modal">×</button>
                    </div>
                    <div class="modal-body-fullscreen modal-body" style="max-height: 75vh; overflow-y: auto;">
                        <div class="row_ row-body-fullscreen ">
                            <div class="col-12 pr-0" id="Contentizquierdo">
                                <div id="contenido_controles_consulta" style="width: 100%">
                                    <div id="div_consulta_gabinetes_migracion" class="container_gabinete_search" style="height: 100%">
                                        <!-- Aquí va el contenido dinámico -->
                                    </div>

                                </div>
                            </div>
                        </div>
                    </div>
                    <div id="error_modal_option_search_gabinete" style="position: relative; width: 100%" class="pl-4 pr-4"></div>
                    <div class="modal-footer justify-content-end" id="modal_footer_option_search_gabinete">
                            <div id="contenido_controles_buton_consulta" style="background-color: white; border-bottom: none" class="">
                            <input type="button" value="Cerrar" title="Cerrar el formulario" data-dismiss="modal" class="btn btn-secondary mr-2" />
                            <input type="button" id="Button_restore_gabinete" title="Limpiar los valores del formulario"  value="Limpiar filtros" class="btn btn-secondary mr-2" />
                            <input type="button" id="Button_search_gabinete"  title="Buscar con los filtros seleccionados" value="Buscar" class="btn btn-primary" />
                        </div>
                    </div>
                </div>
            </div>
        </div>

        <!--Termina popout version de documentos-->
        <div id="ventana_consulta" style="clear:both">     
            <asp:Panel ID="Panel_consulta_documento" runat="server" Style="display: none; width: 100%; height: 100%" CssClass="modal_content_general">
                <asp:ModalPopupExtender ID="ModalPopup_consulta_documento" runat="Server" BackgroundCssClass="FondoAplicacion" TargetControlID="ButtonSalir_consulta_documento"
                    PopupControlID="Panel_consulta_documento" CancelControlID="Buttoncerrar_consulta_documento">
                </asp:ModalPopupExtender>
                <div id="divcabecer_consulta_documento" class="modal_title_superior_ modal-header">
                    <h6 class="modal-title d-inline ml-1">Consulta gabinete</h6>
                    <button type="button" value="Buttoncerrar_consulta_documento" class="close da_event_captive">&times;</button>
                </div>
                <div id="Contenido_consulta_documento" style="color: black; background-color: #FFFFFF; height: 100%; width: 100%; overflow: hidden" class="modal_content_back">
                    <asp:UpdatePanel ID="UpdatePaneliframe_consulta_documento" runat="server" UpdateMode="Conditional" style="overflow: hidden">
                        <ContentTemplate>
                            <iframe id="ifimpre_consulta_documento_" runat="server" style="overflow-x: hidden; width:100%" scrolling="no" frameborder="0"></iframe>
                        </ContentTemplate>
                    </asp:UpdatePanel>
                </div>
                <div style="display: none; height: 1px">
                    <asp:Button ID="Button_consulta_documento" CssClass="invisible" runat="server" Text="" Height="0px" Width="0px" />
                    <asp:Button ID="ButtonSalir_consulta_documento" CssClass="invisible" runat="server" Text="" Height="0px" Width="0px" />
                    <asp:Button ID="Buttoncerrar_consulta_documento" CssClass="invisible" runat="server" Text="" Height="0px" Width="0px" />
                </div>
            </asp:Panel>
        </div>
         <!--mensaje_personalizado-->
        <asp:Panel ID="Panel_mensaje_personalizado" runat="server" Style="display: none; color: black; width: auto; height: auto; z-index: 99999999999">
            <asp:ModalPopupExtender ID="ModalPopupExtender_mensaje_personalizado" runat="server"
                TargetControlID="Button_mensaje_personalizado" BackgroundCssClass="FondoAplicacion"
                CancelControlID="Button_cerrar_mensaje_personalizado" PopupControlID="Panel_mensaje_personalizado">
            </asp:ModalPopupExtender>
            <div class="modal-content">
                <div id="div_persoanlizado" class="modal-header">
                    <a class="modal-title h6 " href="#" style="color: orange"><i class="fas fa-exclamation-triangle"></i></a>
                    <br />
                    <button type="button" onclick="document.getElementById('Button_cerrar_mensaje_personalizado').click();" class="close">&times;</button>
                </div>
                <div id="contenido_procesa_mensaje_personalizado" style="max-width: 450px; max-height: 350px; background-color: white; color: black; overflow: auto" class="modal-body  text-justify">
                    <asp:Label ID="Label_mensaje_personalizado" runat="server" Text="Detalle" Style=""></asp:Label>
                    <asp:Button ID="Button_mensaje_personalizado" CssClass="invisible" runat="server" Text="Button" Height="20px" Width="20px" />
                    <asp:Button ID="ButtonSalir_mensaje_personalizado" CssClass="invisible" runat="server" Text="Button" Height="20px" Width="20px" />
                    <asp:Button ID="Button_cerrar_mensaje_personalizado" CssClass="invisible" runat="Server" />
                </div>
                <div class="modal-footer ">
                    <button type="button" class="btn  btn-light  float-right" style="margin-right: 5px; color: orange" onclick="document.getElementById('Button_cerrar_mensaje_personalizado').click();">Aceptar </button>
                </div>
            </div>
        </asp:Panel>
        <!--Termina mensaje_personalizado-->
        <div id="progres_bar" style="position: fixed; text-align: center; display: none; width: 150px; width: 200px">
            <img src="../workflow/loading.gif" style="vertical-align: middle" alt="Processing" />
            Processing ...
        </div>

        <div id="doc135_detail" class="modal fade" tabindex="-1" role="dialog" aria-labelledby="doc135_detail_title" data-backdrop="false">
            <div class="modal-dialog modal-lg" role="document"><div class="modal-content">
                <div class="modal-header"><h2 class="modal-title" id="doc135_detail_title" data-doc135-detail-title=""></h2><button type="button" class="close" data-dismiss="modal" aria-label="Cerrar detalle">&times;</button></div>
                <div class="modal-body"><table class="table"><caption class="sr-only">Campos autorizados del documento seleccionado</caption><tbody></tbody></table></div>
                <div class="modal-footer"><button type="button" class="btn btn-light" data-dismiss="modal">Cerrar detalle</button></div>
            </div></div>
        </div>
</form>
</body>
</html>
