$(document).ready(function () {
    $.fn.inicio = function () {
               
    }
});
let asmxClient;  //-------wapper de consumo de asmx
let IdGabineteConsulta = 0;
let NombreGabineteConsulta = "";
let spinner;
let _JSIndiceGabinete;
let _JSPopupBusquedaGabinete;
let ContadorProgress = 0;
let LengProgress = 0;

$(window).on("load", function () {
    try {
        var elment = document.getElementsByClassName("da_event_captive");
        if (elment) {
            for (var i = 0; i < elment.length; i++) {
                elment[i].addEventListener("click", event_click, false);
            }
        }
        asmxClient = new ASMXClient(AsmxServicesConfig);
        Doc135EnsureApp();
        spinner = new SpinnerManager();
        InitEventPage();
        LoadFormDocuarchi();
        window.addEventListener("resize", rezize_event);
        ShowModalPopup("ModalPopupExtender_mensaje_personalizado_backgroundElement", "Panel_mensaje_personalizado", 100001);
        auto_zise_docuarchi();
        auto_zise_popup_consulta();
    } catch (e) {
        console.log(" funcion load " + e.message);
    }

});
const LoadFormDocuarchi = async () => {
    try {
        let Result = await ActivaSolicitaListaGabinetesPermitidos();
        if (Result) {
        }
    } catch (ex) {
        return "Error funcion LoadFormDocuarchi " + ex.message;
    }
}
const InitEventPage = () => {
    let array_element = new Array;
    array_element.push({ id: "btnSearhGabinete" }, { id: "Button_search_gabinete" }, { id: "BtnsearchgabineteGeneral" },
        { id: "Button_active_update_index_bacth" }, { id: "Button_activa_elimina_registro_documento" }, { id: "b_opcion_busqueda" },
        { id:"Button_restore_gabinete"}
    );
    for (let i = 0; i < array_element.length; i++) {
        let elment_a_document_production = document.getElementById(array_element[i].id);
        if (elment_a_document_production) {
            elment_a_document_production.addEventListener("click", EventElementClickPromise, false);
        }
    }
}
const HandlerElementEvent = (e) => {
    try {
        let IdTarget = e.currentTarget.id;
        delete_alert_boot();
        switch (IdTarget) {
            //Guarda documento escaneado
            case "btnSearhGabinete":
                EventElementClickPromise(e);
                break;
            case "Button_search_gabinete":
                EventElementClickPromise(e);
                break;
            case "BtnsearchgabineteGeneral":
                EventElementClickPromise(e);
                break;
           
        }
    } catch (ex) {
        console.log("Funcion HandlerElementEvent " + ex.message);
    }
}
const EventElementClickPromise = async (e) => {
    let IdControl = e.currentTarget.id;
    try {
        let result = "";
        delete_alert_boot();
        e.currentTarget.disabled = true;
        spinner.mostrarProgresBar();
        spinner.showOnButton(IdControl, "circle");
        if (IdControl == "btnSearhGabinete") {
            result = await EventSolicitiaFormularioConsulta(e);
            if (result !== "YES") {
                alert_bot(result, 'warning', "error_content_general_docuarchi");
            }
        }
        if (IdControl == "Button_search_gabinete") {  
            result = await EventActivaConsultaAvanzadaGabinete(e);
            if (result !== "YES") {
                alert_bot(result, 'warning', "error_modal_option_search_gabinete");
            }
        }
        if (IdControl == "BtnsearchgabineteGeneral") {
            let HtmlSearh = document.getElementById("textBox_buequeda_general_gabinete");
            result = await EventSolicitaConsultaGeneralGabinete(HtmlSearh.value,2);
            if (result !== "YES") {
                alert_bot(result, 'warning', "error_content_consulta_gabinete");
            }
        }
        if (IdControl == "Button_active_update_index_bacth") { 
            result = await EventActivaMultplexIndexBatch();
            if (result !== "YES") {
                alert_bot(result, 'warning', "error_content_consulta_gabinete");
            }
        }
        if (IdControl == "Button_activa_elimina_registro_documento") {
            spinner.ocultarProgresBar();
            result = await EventActivaEliminarMultiplexRegistros();
            if (result !== "YES") {
                alert_bot(result, 'warning', "error_content_consulta_gabinete");
            }
        }
        if (IdControl == "b_opcion_busqueda") {
            $('#modal_option_search_gabinete').modal("show");
            //result = await openAndPositionModal("modal_option_search_gabinete", "b_opcion_busqueda");
            //if (result !== "YES") {
            //    alert_bot(result, 'warning', "error_content_consulta_gabinete");
            //}
            //AutoZiseModalOptionConsulta();
        }
        if (IdControl == "Button_restore_gabinete") {
            result = await EventRestoreControlOptionConsulta();
            if (result !== "YES") {
                alert_bot(result, 'warning', "error_modal_option_search_gabinete");
            }
        }
    }
    catch (ex) {
        alert_bot(ex.message, 'warning', "error_content_general_docuarchi");
    } finally {
        if (!window.DocuArchiGabineteApp || window.DocuArchiGabineteApp.state.phase !== 'loading') {
            spinner.hideOnButton(IdControl);
            spinner.ocultarProgresBar();
        }
        document.getElementById(IdControl).disabled = false;
        window.DocuArchiGabineteApp?.table.updateControls();
    }
}
function event_click(e) {
    try {
        var k = e.currentTarget.value;
        var d = document.getElementById(k);
        d.click();
        e.preventDefault();
    }
    catch (err) {
        alert(err.message + " Funcion event_click");
    }
}



//📕lISTA GABINETE PERMITIDOS
/**
 * Lista gabinetes permitidos
 * ActivaSolicitaListaGabinetesPermitidos()
 * ServiceSolicitaListaGabinetesPermitidos             BACK END
 * SolicitaGabinetesPermitidosGrupo()                  BACK END
 * SolicitagabinetesPermitidosUsuario()                BACK END
 * */
const ActivaSolicitaListaGabinetesPermitidos = async () => {
    try {
        let resp1 = await asmxClient
            .use("Docuarchi")
            .call("ServiceSolicitaListaGabinetesPermitidos", { Parameter: 0 });
        if (resp1.error) {
            return resp1.message;
        }
        let Data = resp1.data[0];
        let ItemsOption = new Array();
        $.each(Data.item_sistema, function (k, v) {
            ItemsOption.push(v);
        });
        if (document.getElementById('DropDownList_gabinetes')) {
            var element_drow = document.getElementById('DropDownList_gabinetes');
            $("#DropDownList_gabinetes").empty();
            for (var i = 0; i < ItemsOption.length; i++) {
                element_drow[i] = new Option(ItemsOption[i].text, ItemsOption[i].value);
            }
        }
        return "YES";
    } catch (ex) {
        return "Inconsistencia funcion ActivaSolicitaListaGabinetesPermitidos " + ex.message;
    }
}


/**👍👍👍 🚀🚀🚀-ACTIVA Y CONFIGURA EL FORMULARIO DE CONSULTA DE GBINETES Y 
 * SOLICITA PERMISOS DE USUARIO Y DE GRUPO DE USUARIO SOBRE GABINETE
Y CONFIGURA PARAMETROS DE BUSQUEDA AVANZADA 👍👍👍*/
/**
 * EventSolicitiaFormularioConsulta
 * ActivaSolicitaPermisosSessionGabinete
 * ServiceSolicitaPermisosSessionGabinete               BACK END
 * SolicitaPermisosSessionGabinete                      BACK END
 * _JSPopupBusquedaGabinete.LoadJSPopupBusquedaGabinete
 * ServiceCreaInterfazindiceGabinete                    BACK END
 * SolicitaEstructuraValoresCamposIndice                BACK END
 * @param {any} IdGabinete
 * @param {any} NombreGabinete
 */
const ActivaSolicitaPermisosSessionGabinete = async (IdGabinete, NombreGabinete) => {
    try {
        const CDParamenterGabinete = [{ IdGabinete: IdGabinete, NombreGabinete: NombreGabinete }];
        let resp1 = await asmxClient
            .use("Docuarchi")
            .call("ServiceSolicitaPermisosSessionGabinete", { Parameter: CDParamenterGabinete });
        if (resp1.error) {
            return resp1.message;
        }
        return "YES";
    } catch (ex) {
        return "Inconsistencia funcion ActivaSolicitaPermisosSessionGabinete " + ex.message;
    }
}
const EventSolicitiaFormularioConsulta = async (e) => {
    const app = Doc135EnsureApp();
    if (app.state.actionInFlight) return 'Espere a que termine la operación en curso.';
    const select = document.getElementById('DropDownList_gabinetes');
    const option = select.options[select.selectedIndex];
    if (!Number(option.value)) return 'Seleccione el gabinete a consultar';
    app.disposeSuggestions(); app.clearRelatedViews();
    app.state.open({ id: option.value, name: option.text });
    const cabinet = app.state.cabinet;
    app.table.clear(); app.table.message('Ingrese un criterio de búsqueda.'); app.table.updateControls();
    IdGabineteConsulta = cabinet.id;
    NombreGabineteConsulta = cabinet.name;
    const input = document.getElementById('textBox_buequeda_general_gabinete');
    input.value = '';
    document.getElementById('gabinet_title').textContent = cabinet.name;
    try {
        const result = await ActivaSolicitaPermisosSessionGabinete(cabinet.id, cabinet.name);
        if (app.state.cabinet !== cabinet) return 'YES';
        if (result !== 'YES') return result;
        const popup = new JSPopupBusquedaGabinete({ IdGabineteConsulta: cabinet.id, NombreGabineteConsulta: cabinet.name, IdmagenGabinete: 0, NameEspaceControl: '', NameControlPadre: 'div_consulta_gabinetes_migracion', NameClassControlGroup: 'consulta_gabinetes_migracion' });
        _JSPopupBusquedaGabinete = popup;
        const loaded = await popup.LoadJSPopupBusquedaGabinete();
        if (app.state.cabinet !== cabinet) return 'YES';
        if (loaded !== 'YES') return loaded;
        app.table.setSearchFields(popup.ArregloEstructuraControles.filter(field => !['ID','DATE1'].includes(field.name_campo)).map(field => ({ name: field.name_campo, title: field.aleas_campo })));
        const suggestionField = document.getElementById('doc135_search_field');
        const suggestionMode = document.getElementById('doc135_search_mode');
        app.bindGeneralSuggestions = () => {
            app.disposeGeneralSuggestions();
            app.generalSuggestionCleanup = window.DocuArchiGabinete.bindAutocomplete(input, app.client, app.state, value => EventSolicitaConsultaGeneralGabinete(value, 2), {
                mode: 'Prefijo', requireField: true, presentation: 'listbox', label: 'el campo elegido',
                getField: () => suggestionField?.value || null,
                scopeElements: [suggestionField, suggestionMode]
            });
        };
        app.suggestionCleanups.push(() => app.disposeGeneralSuggestions());
        app.setSearchCollapsed(false);
        $('#consulta_gabinete').modal('show');
        AutoZiseConsultaModal();
        return 'YES';
    } catch (_) {
        return app.state.cabinet === cabinet ? 'No fue posible abrir la consulta. Intente nuevamente.' : 'YES';
    }
};


//👍👍👍-----CONSULTA AVANZADA GABINETE 👍👍👍
/**
 * _JSPopupBusquedaGabinete._ConsultaOpcionesGabinete()
 * _JSPopupBusquedaGabinete._SolicitaDatosConsulta()
 * ServiceConsultaGabinete                                  BACK END
 * ConsultaGabinete                                         BACK END
 * SolicitaEstructuraCamposGabinetePorId                    BACK END
 * SolicitaEstructuraCamposConsultaGabineteBootStra         BACK END
 * SolicitaNombreGabinetePorId                              BACK END
 * SolicitasqlConsultaGabinete                              BACK END
 * SolicitaEstructuraConsultaGabinete                       BACK END
 * @param {any} e
 */
const EventActivaConsultaAvanzadaGabinete = async (e) => {
    try {
        let Result = await _JSPopupBusquedaGabinete._ConsultaOpcionesGabinete();
        if (Result != "YES") { return Result };

        $('#modal_option_search_gabinete').modal("hide");
        return Result;
    } catch (ex) {
        return "Inconsistencia funcion EventActivaConsultaAvanzadaGabinete " + ex.message;
    }
}
/**
 * Activa limpiar los controles del formulario de consulta avanzada
 * @param {any} e
 */
const EventRestoreControlOptionConsulta = async (e) => {
    try {
        let Result = await _JSPopupBusquedaGabinete._ElementTextClear();
        if (Result != "YES") { return Result };
        Result = await _JSPopupBusquedaGabinete._ElementDangerAlertClearClass();
        const app = Doc135EnsureApp();
        if (!app.state.actionInFlight) { app.state.invalidate(); app.state.criteria = null; app.state.phase = 'idle'; app.table.clear(); app.table.message('Ingrese un criterio de búsqueda.'); app.table.updateControls(); }
        return Result;
    } catch (ex) {
        return "Inconsistencia funcion EventRestoreControlOptionConsulta " + ex.message;
    }
}



//👍👍👍-----CONSULTA GENERAL DE GABINETE 👍👍👍
/**
 * EventSolicitaConsultaGeneralGabinete
 * ServiceConsultaGabinete                                  BACK END
 * ConsultaGabinete                                         BACK END
 * SolicitaEstructuraCamposGabinetePorId                    BACK END
 * SolicitaEstructuraCamposConsultaGabineteBootStra         BACK END
 * SolicitaNombreGabinetePorId                              BACK END
 * SolicitasqlConsultaGabinete                              BACK END
 * SolicitaEstructuraConsultaGabinete                       BACK END
 * @param {any} ValorConsulta
 * @param {any} TipoConsulta
 */
const EventSolicitaConsultaGeneralGabinete = async (ValorConsulta, TipoConsulta) => {
    const app = Doc135EnsureApp();
    const mode = document.getElementById('doc135_search_mode').value;
    const field = document.getElementById('doc135_search_field').value;
    if (mode !== 'Contiene' && !field) return 'Seleccione un campo para la búsqueda exacta o por prefijo.';
    return app.table.run({ TipoConsulta: 'General', Termino: ValorConsulta, ModoTexto: mode, CampoTexto: field || null, Filtros: [], Orden: { Campo: 'ID', Direccion: 'ASC' }, TamanoPagina: Number(document.getElementById('doc135_page_size').value) });
};


//👍👍👍-----VISUALIZA DOCUMENTO GABINETE 👍👍👍
/**
 * EventActivaVisualizaDocumento
 * ServiceSolicitaUrlVisorConsulta               BACK END
 * SolicitaUrlVisorConsulta                      BACK END
 * SolicitaIdTipoImagen                          BACK END
 * SolicitaExtensionArchivoGabineteTipoImagen    BACK END
 * @param {any} Idmagen
 */
const EventActivaVisualizaDocumento = async (Idmagen) => {
    const selected = Doc135CurrentDocument(Idmagen);
    if (!selected) return 'El documento no pertenece a la página vigente.';
    const { app, cabinet, generation, row } = selected;
    try {
        const CDParamenterGabinete = [{ IdGabinete: cabinet.id, NombreGabinete: cabinet.name, IdImagen: row.ID }];
        let resp1 = await asmxClient
            .use("Docuarchi")
            .call("ServiceSolicitaUrlVisorConsulta", { Parameter: CDParamenterGabinete });
        if (app.state.cabinet !== cabinet || app.state.generation !== generation) return 'YES';
        if (resp1.error) {
            return resp1.message + resp1.status;
        }
        if (resp1.message != "YES") {
            return resp1.message;
        }
        let Data = resp1.data[0];
        document.getElementById("Iframe_visor_migracion_documento").src = Data.url_iframe;
        document.getElementById("h_title_gabinete_image_migracion").innerText = "DOCUMENTO  : " + row.ID + "  GABINETE : " + cabinet.name;
        $("#modal_visor_migracion_documento").off('shown.bs.modal.doc135Dismiss').modal("show");
        return "YES";
    } catch (ex) {
        return "Inconsistencia funcion EventActivaVisualizaDocumento " + ex.message;
    }
}



//👍👍👍-----ACTUALIZA INDICE GABINETE 👍👍👍
/**
 * EventActivaIdiceBatch
 * _JSIndiceGabinete._LoadIndexGabinete
 * ServiceCreaInterfazindiceGabinete              BACK END
 * SolicitaEstructuraValoresCamposIndice          BACK END
 * SolicitaEstructuraCamposGabinete               BACK END
 * AsignaDatosIndiceDocumento                     BACK END
 * AsignaDatosEstructuraGeneralIndice             BACK END
 * _JSIndiceGabinete._EventActivaActualizaIndice
 * ServiceActualizaIndiceBatchGabinete            BACK END
 * ActualizaIndiceDocumentoGabinete               BACK END
 * Dependencia   JSIindiceGabinete
 * Fecha 2025-09-09 Miguel Urueta
 * @param {any} Idmagen
 */
const EventActivaIdiceBatch = async (Idmagen) => {
    const selected = Doc135CurrentDocument(Idmagen);
    if (!selected) return 'El documento no pertenece a la página vigente.';
    try {
        let Option = [{
            IdGabineteConsulta: selected.cabinet.id, NombreGabineteConsulta: selected.cabinet.name,
            IdmagenGabinete: selected.row.ID, NameParent: "parent_workflow", NameEspaceControl: "class_indice_batch_gabinete_001",
            NameModulo: "DOCUARCHI", NameTable: "table_consulta_gabinete", NameAsmxUpdaTeIndice: "ServiceActualizaIndiceBatchGabinete",
            OptionIndice:2
        }];
        _JSIndiceGabinete = new JSindiceGabinete(Option[0]);
        let Result = await _JSIndiceGabinete._LoadIndexGabinete();
        return Result;
    } catch (ex) {
        return "Inconsistencia EventActivaIdiceBatch " + ex.message;
    }
}


//👍👍👍-----ACTUALIZA MULTIPLEX INDICES GABINETE 👍👍👍
/**
 * _EventActivaActualizaIndiceBatch
 * _JSIndiceGabinete._LoadIndexGabinete
 * ServiceCreaInterfazindiceGabinete              BACK END
 * SolicitaEstructuraValoresCamposIndice          BACK END
 * SolicitaEstructuraCamposGabinete               BACK END
 * AsignaDatosIndiceDocumento                     BACK END
 * AsignaDatosEstructuraGeneralIndice             BACK END
 * JSProgresBarBoot(_OPtionProgresBar)            🚀Envia la progress los indices actualizar
 * ServiceActualizaIndiceBatchGabinete            BACK END
 * ActualizaIndiceDocumentoGabinete               BACK END
 * Dependencia   JSIindiceGabinete  JSProgresBar
 * Fecha 2025-09-09 Miguel Urueta
 */
const EventActivaMultplexIndexBatch = async () => {
    try {
        let SelectionTable = new Array();
        SelectionTable = $('#' + 'table_consulta_gabinete').bootstrapTable('getSelections');
        if (SelectionTable.length == 0) { return  "Debe seleccionar los ítems de la tabla que desea actualizar." }
        const app = Doc135EnsureApp();
        if (!SelectionTable.every(row => app.state.owns(row))) return 'La selección no pertenece a la página vigente.';
        const cabinet = app.state.cabinet;
        let Option = [{
            IdGabineteConsulta: cabinet.id, NombreGabineteConsulta: cabinet.name,
            IdmagenGabinete: SelectionTable[0].ID, NameParent: "parent_workflow", NameEspaceControl: "class_indice_batch_gabinete_001",
            NameModulo: "DOCUARCHI", NameTable: "table_consulta_gabinete", NameAsmxUpdaTeIndice: "ServiceActualizaIndiceBatchGabinete"
        }];
        _JSIndiceGabinete = new JSindiceGabinete(Option[0]);
        let Result = await _JSIndiceGabinete._LoadIndexGabinete();
        return Result;
    } catch (ex) {
        return "Inconsistencia general funcion EventActivaMultplexIndexBatch " + ex.message
    }
}


//👍👍👍-----ELIMINAR REGISTRO DOCUMENTO 👍👍👍
/**
 * EventActivaEliminaRegistro
 * ElimnaRegistroDcoumento
 * ServiceEliminaDocumentoGabinete                BACK END
 * EliminarDocumentosGabinete                     BACK END
 * @param {any} Idmagen
 */
const EventActivaEliminaRegistro = async (Idmagen) => {
    try {
        let CDParamenterGabinete = [{
            IdGabinete: IdGabineteConsulta, NombreGabinete: NombreGabineteConsulta,
            IdImagen: Idmagen,
            NombreModulo: "DOCUARCHI"
        }];
      
       let Result = await ElimnaRegistroDcoumento(CDParamenterGabinete);
        return Result;
    } catch (ex) {
        return "Inconsistencia EventActivaIdiceBatch " + ex.message;
    }
}


//👍👍👍-----ELIMINAR MULTIPLEX REGISTROS DE  DOCUMENTOS 👍👍👍
/**
 * EventActivaEliminarMultiplexRegistros
 * JSProgresBarBoot(_OPtionProgresBar)            🚀Envia AL progress los registros a eliminar para iterar
 * ElimnaRegistroDcoumento
 * ServiceEliminaDocumentoGabinete                BACK END
 * EliminarDocumentosGabinete                     BACK END
 * Dependencia    JSProgresBar
 * Fecha 2025-09-09 Miguel Urueta
 * @param {any} Idmagen
 */
const EventActivaEliminarMultiplexRegistros = async () => {
    const app = Doc135EnsureApp();
    const selected = $('#table_consulta_gabinete').bootstrapTable('getSelections');
    if (!selected.length) return 'Seleccione los registros de esta página que desea eliminar.';
    const lease = app.state.startAction(selected);
    if (!lease) return 'La selección cambió o hay una operación en curso. Consulte nuevamente.';
    app.table.updateControls();
    try {
        const confirmation = await JSPopupConfirmInit({ TitlePopup: 'Eliminar registros', MensajepPoput: '¿Desea eliminar ' + lease.ids.length + ' documentos seleccionados de esta página?', NameContenPopup: 'parent_workflow' });
        if (confirmation.ReSulTPopup !== 'YES' || !app.state.actionCurrent(lease)) return 'YES';
        const failed = [];
        for (const id of lease.ids) {
            if (!app.state.actionCurrent(lease)) break;
            const result = await ElimnaRegistroDcoumento([{ IdGabinete: lease.cabinet.id, NombreGabinete: lease.cabinet.name, IdImagen: id, NombreModulo: 'DOCUARCHI' }]);
            if (result !== 'YES') failed.push(id);
            else app.state.rows = app.state.rows.filter(row => String(row.ID) !== String(id));
        }
        return failed.length ? 'No fue posible eliminar los documentos: ' + failed.join(', ') + '. Los demás no se repetirán.' : 'YES';
    } finally { app.state.finishAction(); app.table.updateControls(); }
};

const ElimnaRegistroDcoumento = async (CDParamenterGabinete) => {
    try {
        let resp1 = await asmxClient
            .use("Docuarchi")
            .call("ServiceEliminaDocumentoGabinete", { Parameter: CDParamenterGabinete });
        if (resp1.error) {
            return `${resp1.message} ${resp1.status}`;
        }
        if (resp1.message !== "YES") {
            return resp1.message;
        }
        let Result = "";
        Result = await deleteRecordById("table_consulta_gabinete", CDParamenterGabinete[0].IdImagen);
        if (Result !== "YES") { return Result; }
        return "YES";
    } catch (ex) {
        return "Incosistecia funcion ElimnaRegistroDcoumento " + ex.message;
    }
}

//👍👍👍-----GESTIONA VERSIONES DEl DOCUMENTO 👍👍👍
/**
 * EvenActivaVersionadoDocumento
 * ShowListVersionDocumento
 * @param {any} Idmagen
 */
async function Doc135LoadVersions(component, isCurrent, ticket, app) {
    const modal = document.getElementById('modal_version_document'), $modal = $(modal);
    const body = modal.querySelector('#modal_verson_dcoument_full_screen > .modal-body-fullscreen');
    const toolbar = body.querySelector('#tool_bar_version_document'), layout = body.querySelector('.row-body-fullscreen');
    const table = modal.querySelector('#tabl_lista_version_documento'), $table = $(table);
    const viewer = modal.querySelector('#Iframe_document_visor_version');
    const status = document.createElement('p'); status.id = 'doc135_versions_status'; status.setAttribute('role', 'status'); status.setAttribute('aria-live', 'polite'); status.setAttribute('aria-atomic', 'true'); body.prepend(status);
    const preview = document.createElement('p'); preview.className = 'doc135-version-preview-hint'; preview.textContent = 'Seleccione una versión para visualizarla.'; viewer.parentElement.prepend(preview);
    modal.classList.add('doc135-versions'); modal.setAttribute('aria-labelledby', 'title_version_documento'); modal.setAttribute('aria-modal', 'true');
    modal.querySelector('[data-dismiss]').setAttribute('aria-label', 'Cerrar versiones');
    modal.querySelector('#title_version_documento').textContent = 'Versiones del documento ' + component.settings.IdImagen;
    modal.querySelector('#h_title_gabinete_image').textContent = component.settings.Gabinete + ' · Documento ' + component.settings.IdImagen;
    viewer.src = 'about:blank';
    const phase = (name, count = 0) => {
        if (!isCurrent()) return;
        modal.dataset.doc135VersionPhase = name; modal.setAttribute('aria-busy', String(name === 'loading'));
        toolbar.hidden = name === 'loading' || name === 'error'; layout.hidden = name !== 'ready';
        status.textContent = name === 'loading' ? 'Consultando versiones…' : name === 'empty' ? 'Este documento no tiene versiones registradas.' : name === 'error' ? 'No fue posible consultar las versiones. Cierre esta ventana y vuelva a intentarlo.' : count + (count === 1 ? ' versión registrada. ' : ' versiones registradas. ') + 'Seleccione una para visualizarla.';
        status.classList.toggle('text-danger', name === 'error');
        if (name === 'empty' || name === 'error') { viewer.src = 'about:blank'; preview.hidden = false; }
        ticket.resize?.();
    };
    let resizeFrame = null;
    ticket.resize = () => {
        if (!isCurrent() || resizeFrame) return;
        resizeFrame = requestAnimationFrame(() => {
            resizeFrame = null; if (!isCurrent()) return;
            const parent = document.getElementById('consulta_gabinete');
            modal.style.setProperty('--doc135-visible-height', parent.style.getPropertyValue('--doc135-visible-height') || innerHeight + 'px');
            if ($table.data('bootstrap.table') && modal.dataset.doc135VersionPhase === 'ready') $table.bootstrapTable('resetView', { height: Math.max(120, modal.querySelector('#content_tabl_lista_version_documento').clientHeight) });
        });
    };
    const refresh = () => {
        if (!isCurrent() || !ticket.loaded || !$table.data('bootstrap.table')) return;
        const count = $table.bootstrapTable('getData').length; phase(count ? 'ready' : 'empty', count);
    };
    $table.on('post-body.bs.table.doc135Versions', refresh);
    const previewLoaded = () => { if (isCurrent()) preview.hidden = !['', 'about:blank'].includes(viewer.getAttribute('src') || ''); };
    viewer.addEventListener('load', previewLoaded);
    $modal.on('hide.bs.modal.doc135Versions', () => ticket.cancel())
        .on('hidden.bs.modal.doc135Versions', () => { $table.off('.doc135Versions'); $modal.off('.doc135Versions'); viewer.removeEventListener('load', previewLoaded); viewer.src = 'about:blank'; if (resizeFrame) cancelAnimationFrame(resizeFrame); })
        .on('shown.bs.modal.doc135Versions', () => { if (!isCurrent()) { $modal.modal('hide'); return; } modal.querySelector('[data-dismiss]').focus(); ticket.resize(); })
        .on('keydown.doc135Versions', event => {
            if (event.key !== 'Tab') return;
            const stops = Array.from(modal.querySelectorAll('button,a[href],input,select,textarea,iframe,[tabindex]')).filter(element => element.tabIndex >= 0 && !element.disabled && element.getClientRects().length);
            const first = stops[0], last = stops[stops.length - 1]; if (!first) return;
            if (event.shiftKey && (document.activeElement === first || document.activeElement === modal)) { event.preventDefault(); last.focus(); }
            else if (!event.shiftKey && document.activeElement === last) { event.preventDefault(); first.focus(); }
        });
    phase('loading'); $modal.off('shown.bs.modal.doc135Dismiss').modal({ backdrop: false, show: true });
    const read = (url, data) => new Promise((resolve, reject) => {
        let xhr;
        const finish = callback => value => { ticket.requests.delete(xhr); callback(value); };
        xhr = $.ajax(url, {
            data: JSON.stringify(data), dataType: 'json', type: 'POST', contentType: 'application/json; charset=utf-8', timeout: 15000,
            success: finish(payload => {
                if (!isCurrent()) { resolve(null); return; }
                const item = payload?.d?.[0];
                if (!item || item.Error_result !== 'YES') reject(new Error('VERSION_READ_FAILED')); else resolve(item);
            }),
            error: finish(() => reject(new Error('VERSION_READ_FAILED')))
        });
        if (xhr?.abort) ticket.requests.add(xhr);
    });
    let previewSequence = 0;
    component.settings.ReadVersionPreview = async id => {
        if (!isCurrent() || !$table.data('bootstrap.table') || !$table.bootstrapTable('getData').some(row => String(row.id_registro_version) === String(id))) return;
        const sequence = ++previewSequence;
        viewer.src = 'about:blank'; preview.hidden = false; preview.textContent = 'Cargando versión…';
        try {
            const result = await read('../webservice/WebServiceVersionDocumento.asmx/Service_solicita_documentos_version', { id_registro_version: id });
            if (!isCurrent() || sequence !== previewSequence || !$table.bootstrapTable('getData').some(row => String(row.id_registro_version) === String(id))) return;
            if (typeof result.url_iframe !== 'string' || !result.url_iframe) throw new Error('VERSION_READ_FAILED');
            viewer.src = result.url_iframe;
        } catch (_) { if (isCurrent() && sequence === previewSequence) { preview.textContent = 'No fue posible visualizar esta versión. Seleccione una versión para volver a intentarlo.'; preview.hidden = false; } }
    };
    try {
        for (const method of ['_ModalShowLoadVersion', '_ModalShowDetailVersion']) {
            if (await component[method]() !== 'YES') throw new Error('VERSION_READ_FAILED');
            if (!isCurrent()) return 'YES';
        }
        const metadata = await read('../webservice/WebServiceDocuarchi.asmx/Service_solicita_estructura_configuracion_gabinete', { gabinete: component.settings.Gabinete });
        if (!isCurrent()) return 'YES';
        if (Number(metadata.id_gabinete) !== app.state.cabinet.id) throw new Error('VERSION_READ_FAILED');
        const result = await read('../webservice/WebServiceVersionDocumento.asmx/Service_lista_versiones_de_documentos', { id_imagen: component.settings.IdImagen, id_gabinete: Number(metadata.id_gabinete) });
        if (!isCurrent()) return 'YES';
        if (!Array.isArray(result.ILIST_lista_detalle_version_document)) throw new Error('VERSION_READ_FAILED');
        ID_GABINETE_VERSION_DOCUMENTO = Number(metadata.id_gabinete);
        ticket.loaded = true;
        init_row_constant_table_boostrap_table('tabl_lista_version_documento', result.ILIST_lista_detalle_version_document, 'content_tabl_lista_version_documento', null, null, '', 'single', 'bt-selected', false, false, false, false, ['active_version_document_view_document']);
        refresh();
    } catch (_) { if (isCurrent()) phase('error'); }
    return 'YES';
}

const EvenActivaVersionadoDocumento = async (Idmagen) => {
    const selected = Doc135CurrentDocument(Idmagen);
    if (!selected) return 'El documento no pertenece a la página vigente.';
    const { app, cabinet, generation, row } = selected;
    if (app.versionRead?.isCurrent()) return 'YES';
    app.versionRead?.cancel();
    const ticket = { closed: false, requests: new Set(), cancel() { this.closed = true; for (const request of this.requests) request.abort(); this.requests.clear(); } };
    const isCurrent = () => !ticket.closed && app.versionRead === ticket && app.state.cabinet === cabinet && app.state.generation === generation && app.state.phase === 'ready';
    ticket.isCurrent = isCurrent; app.versionRead = ticket;
    try {
        let Result = "";
        let option =
            ({
                IdImagen: row.ID, Gabinete: cabinet.name, name_class_element_icono_aspnet: "",
                DocumentoTilte: "Versiones del documento", OptionRemPlazo: "", ContentError: "error_content_consulta_gabinete",
                NameControlParent: "parent_workflow", NameModulo: "DOCUARCHI", TipoModulo:4, ContextIsCurrent: isCurrent,
                LoadReadPresentation: (component, current) => Doc135LoadVersions(component, current, ticket, app)
            })
        $('#modal_version_document').off('shown.bs.modal.doc135Dismiss');
        Result = await ShowListVersionDocumento(option);
        if (app.state.cabinet !== cabinet || app.state.generation !== generation) return 'YES';
        return typeof Result === 'string' ? Result : 'YES';
    } catch (ex) {
        ticket.cancel();
        return 'No fue posible consultar las versiones. Vuelva a intentarlo.';
    }
}
function operateFormattertablebootmig(value, row, index) {
    const ident = table_boot_return_objet_jonson(row);
    const fileIcon = parseInt(ident.ESTADO_FIRMA_DIGITAL) === 1 ? 'fa-file-certificate' : TableAgregaIconoAwesonGabinete(ident.DBT);
    // Only application-owned icon tokens enter markup; document values stay in escaped columns.
    const icon = /^[a-zA-Z0-9_ -]+$/.test(fileIcon) ? fileIcon : 'fa-file';
    return '<div class="doc135-row-actions">' +
        '<button type="button" class="active_view_document btn btn-sm" title="Visualiza documento"><i aria-hidden="true" class="fas ' + icon + '"></i> Ver</button>' +
        '<button type="button" class="active_view_detail_row btn btn-sm" title="Detalle del documento"><i aria-hidden="true" class="fas fa-list"></i> Detalle</button>' +
        '<div class="dropdown"><button type="button" class="btn btn-sm doc135-more" data-toggle="dropdown" aria-haspopup="true" aria-expanded="false" aria-label="Más acciones del documento" title="Más acciones">⋯</button>' +
        '<div class="dropdown-menu dropdown-menu-right">' +
        '<button type="button" class="active_view_version dropdown-item"><i aria-hidden="true" class="fas fa-history"></i> Versiones del documento</button>' +
        '<button type="button" class="active_indice_documento dropdown-item"><i aria-hidden="true" class="fas fa-info-circle"></i> Índice del documento</button>' +
        '<button type="button" class="elimina_registro_documento dropdown-item text-danger"><i aria-hidden="true" class="fas fa-trash-alt"></i> Eliminar documento</button>' +
        '</div></div></div>';
}
const EventExtenOperateEvent = async (e, value, row, index, ContentError, NameOperate) => {
    e.preventDefault();
    const app = Doc135EnsureApp();
    if (!app.state.owns(row)) return;
    const generation = app.state.generation;
    const childModal = { active_view_document: 'modal_visor_migracion_documento', active_view_version: 'modal_version_document', active_indice_documento: 'modal_actualiza_indice_batch_gabinete_001' }[NameOperate];
    if (childModal && typeof app.rememberChildFocus === 'function') app.rememberChildFocus(childModal, e.currentTarget);
    let result = 'YES';
    if (NameOperate === 'elimina_registro_documento') {
        const lease = app.state.startAction([row]);
        if (!lease) return;
        app.table.updateControls();
        try {
            const confirmation = await JSPopupConfirmInit({ TitlePopup: 'Eliminar registro', MensajepPoput: '¿Desea eliminar el documento?', NameContenPopup: 'parent_workflow' });
            if (confirmation.ReSulTPopup !== 'YES' || !app.state.actionCurrent(lease)) return;
            result = await ElimnaRegistroDcoumento([{ IdGabinete: lease.cabinet.id, NombreGabinete: lease.cabinet.name, IdImagen: row.ID, NombreModulo: 'DOCUARCHI' }]);
            if (result === 'YES') app.state.rows = app.state.rows.filter(current => String(current.ID) !== String(row.ID));
        } finally { app.state.finishAction(); app.table.updateControls(); }
    } else if (NameOperate === 'active_view_document') result = await EventActivaVisualizaDocumento(row.ID);
    else if (NameOperate === 'active_indice_documento') result = await EventActivaIdiceBatch(row.ID);
    else if (NameOperate === 'active_view_version') result = await EvenActivaVersionadoDocumento(row.ID);
    if (result !== 'YES' && app.state.generation === generation) app.table.message(result, true);
};


window.operateEvents  =  {
    'click .elimina_registro_documento': (e, value, row, index) => {
        
        EventExtenOperateEvent(e, value, row, index, "error_content_consulta_gabinete", "elimina_registro_documento");

    }, 'click .active_indice_documento': (e, value, row, index) => {
        EventExtenOperateEvent(e, value, row, index, "error_content_consulta_gabinete", "active_indice_documento");

    }, 'click .active_view_version': (e, value, row, index) => {
        EventExtenOperateEvent(e, value, row, index, "error_content_consulta_gabinete", "active_view_version");
    }, 'click .active_view_document': (e, value, row, index) => {
        EventExtenOperateEvent(e, value, row, index, "error_content_consulta_gabinete", "active_view_document");
       

    }, 'click .active_view_detail_row': (e, value, row, index) => {
        e.preventDefault();
        const app = Doc135EnsureApp();
        window.DocuArchiGabinete.showDetail(app.state, row, e.currentTarget);
    }
}
function rezize_event() {
    try {
        auto_zise_docuarchi();
        auto_zise_popup_consulta();
        AutoZiseConsultaModal();
        //AutoZiseModalOptionConsulta();
    } catch (ex) {
        alert(ex.message + " Función rezize_event")
    }
}
function ShowModalPopup(modalPopupId_, name_panel, zIndex) {
    try {
        var modalPopupId = document.getElementById(modalPopupId_);
        var name_panel_ = document.getElementById(name_panel);
        var modalPopupBehavior = modalPopupId;
        zIndex = typeof (zIndex) != 'undefined' ? zIndex : null;
        if (zIndex != null) {
            modalPopupBehavior.style.zIndex = zIndex;
            name_panel_.style.zIndex = zIndex + 1;
        }
    }
    catch (ex) {
        alert('Exception in ShowModalPopup: ' + ex.message);
    }
}
function auto_zise_popup_consulta() {
    try {
        var espacio_iframe = 420;
        var hidenpadre = 0;
        var with_frame = 420;
        if (window.innerHeight) {
            //navegadores basados en mozilla 
            espacio_iframe = window.innerHeight;
            with_frame = window.innerWidth;
        } else {
            if (document.body.clientHeight) {
                //Navegadores basados en IExplorer, es que no tengo innerheight 
                espacio_iframe = document.body.clientHeight;
                with_frame = document.body.clientWidth;
            } else {
                //otros navegadores y iframe
                //hidenpadre = $('#Hiddenheigpaginapopup', window.parent.document).val(); Contenido_consulta_documento tol_pie

            }
        }

        /*var heigconetedor = (espacio_iframe - 1) - (((espacio_iframe - 1) * 1) / 100);
        var widthconetedor = (with_frame - 1) - (((with_frame - 1) * 1) / 100);
        $('#Panel_consulta_documento').css("height", heigconetedor + "px");
        $('#Contenido_consulta_documento').css("height", heigconetedor + "px");
        $('#ifimpre_consulta_documento').css("height", heigconetedor + "px");
        $('#Panel_consulta_documento').css("width", widthconetedor + "px");
        $('#Contenido_consulta_documento').css("width", widthconetedor + "px");
        $('#ifimpre_consulta_documento').css("width", widthconetedor + "px");*/
        //corrige el posicionamiento horizontal del modalpopuextender, la propiedad width del panel debe estar en auto
        //var widtth_procent_left_rigth = (with_frame - document.getElementById("Panel_agregar_expediente_carpeta").clientHeight) / 2;
        //$('#Panel_agregar_expediente_carpeta').css("left", (Math.round(widtth_procent_left_rigth)) + "px");
        var heig_porcent = espacio_iframe - ((espacio_iframe * 1) / 100);  // Indica el porcentaje de espacio vertical del elemento
        $('#Panel_consulta_documento').css("height", (heig_porcent) + "px"); //Asigna altura al panel contenedor del modal
        //Asgina el valor del contenido central del modal  contenedor bootstraf  menos la suma del footer y la cabecera
        $('#Contenido_consulta_documento').css("height", (document.getElementById("Panel_consulta_documento").clientHeight - (document.getElementById("divcabecer_consulta_documento").clientHeight + 2)) + "px");
        //Para los modal que contiene gred
        $('#ifimpre_consulta_documento_').css("height", (document.getElementById("Contenido_consulta_documento").clientHeight - 2) + "px");
    }
    catch (err) {
        alert(err.message + " funcion auto_zise_docuarchi " + err.message);
    }
}

function auto_zise_docuarchi() {
    try {
        var espacio_iframe = 420;
        var hidenpadre = 0;
        var with_frame = 420;
        if (window.innerHeight) {
            //navegadores basados en mozilla 
            espacio_iframe = window.innerHeight;
            with_frame = window.innerWidth;
        } else {
            if (document.body.clientHeight) {
                //Navegadores basados en IExplorer, es que no tengo innerheight 
                espacio_iframe = document.body.clientHeight;
                with_frame = document.body.clientWidth;
            } else {
                //otros navegadores y iframe
                //hidenpadre = $('#Hiddenheigpaginapopup', window.parent.document).val();

            }
        }

        var heigconetedor = (espacio_iframe - 5) - (((espacio_iframe - 5) * 95) / 100);
        $('#menu_tulbar').css("height", heigconetedor + "px");
        $('#bar_herramineta').css("height", heigconetedor + "px");
        heigconetedor = (espacio_iframe - 5) - (((espacio_iframe - 5) * 10) / 100);
        $('#area_trabjo').css("height", heigconetedor + "px");
        heigconetedor = (espacio_iframe - 5) - (((espacio_iframe - 5) * 15) / 100);
        $('#div_carpetas').css("height", heigconetedor + "px");
        heigconetedor = (espacio_iframe - 5) - (((espacio_iframe - 5) * 95) / 100);
        $('#tol_pie').css("height", heigconetedor + "px");
       
       
    }
    catch (err) {
        alert(err.message + " funcion auto_zise_docuarchi " + err.message);
    }
}
function AutoZiseConsultaModal() {
    const app = window.DocuArchiGabineteApp;
    if (app && typeof app.table.resize === 'function') app.table.resize();
}
function AutoZiseModalOptionConsulta() {
    try {
        var espacio_iframe = 420;
        var hidenpadre = 0;
        var with_frame = 420;
        if (window.innerHeight) {
            //navegadores basados en mozilla 
            espacio_iframe = window.innerHeight;
            with_frame = window.innerWidth;
        } else {
            if (document.body.clientHeight) {
                //Navegadores basados en IExplorer, es que no tengo innerheight 
                espacio_iframe = document.body.clientHeight;
                with_frame = document.body.clientWidth;
            } else {
                //otros navegadores y iframe
                //hidenpadre = $('#Hiddenheigpaginapopup', window.parent.document).val(); 

            }
        }

        $('#Contentizquierdo').css("height", ((espacio_iframe - (60 + document.getElementById("tool_bar_version_document").clientHeight)) - 1) + "px");
        //$('#sidebar_').css("height", ((espacio_iframe - (60 + document.getElementById("tool_bar_version_document").clientHeight)) - 1) + "px");
        $("#contenido_controles_consulta").css("height", (document.getElementById("Contentizquierdo").clientHeight) - (document.getElementById('contenido_controles_buton_consulta').clientHeight) + "px");
        //$("#contenido_consulta_gabinetes_migracion").css("height", (document.getElementById("Contentizquierdo").clientHeight) - (document.getElementById('contenido_controles_buton_consulta').clientHeight) + "px");
        


    } catch (ex) { alert("Funcion AutoZiseModalOptionConsulta " + ex.message); }

}
function progres_hiden(progres) {
    $("#progres_bar").css("display", "none");
    
    
}
//ACTIVA EL GIF DE PROGRESO DE UN EVENTO
function posicion_update_pogres(progres) {
    try {
        var espacio_iframe = 420;
        var hidenpadre = 0;
        var with_frame = 420;
        if (window.innerHeight) {
            //navegadores basados en mozilla 
            espacio_iframe = window.innerHeight;
            with_frame = window.innerWidth;
        } else {
            if (document.body.clientHeight) {
                //Navegadores basados en IExplorer, es que no tengo innerheight 
                espacio_iframe = document.body.clientHeight;
                with_frame = document.body.clientWidth;
            } else {
                //otros navegadores y iframe
                //hidenpadre = $('#Hiddenheigpaginapopup', window.parent.document).val();

            }
        }
        var prog = document.getElementById(progres);
        var widtop = (espacio_iframe / 2);
        var heitop = (with_frame / 2);
        prog.style.top = widtop + "px";
        prog.style.left = heitop + "px";
        prog.style.zIndex = "1000009";
        $("#progres_bar").css("display", "block");
        prog.style.position = "fixed";
    }
    catch (err) {
        alert(err.message + " funcion posicion_update_pogres " + err.message);
    }

}


function Doc135CurrentDocument(id) {
    const app = Doc135EnsureApp();
    const row = app.state.rows.find(current => String(current.ID) === String(id));
    return app.state.owns(row) ? { app, row, cabinet: app.state.cabinet, generation: app.state.generation } : null;
}

function Doc135CloseRelatedViews() {
    window.DocuArchiGabineteApp?.versionRead?.cancel();
    // Bootstrap ignores hide while its opening transition is still running.
    $('#doc135_detail,#modal_visor_migracion_documento,#modal_version_document')
        .off('shown.bs.modal.doc135Dismiss')
        .one('shown.bs.modal.doc135Dismiss', function () { $(this).modal('hide'); })
        .modal('hide');
    const frame = document.getElementById('Iframe_visor_migracion_documento');
    if (frame) frame.src = 'about:blank';
}

function Doc135EnsureApp() {
    if (window.DocuArchiGabineteApp) return window.DocuArchiGabineteApp;
    const api = window.DocuArchiGabinete;
    const state = new api.QueryState();
    const client = new api.QueryClient(AsmxServicesConfig.Docuarchi, undefined, '../webservice/GabineteQueryRead.ashx');
    const table = new api.QueryTable(state, client);
    const app = { state, client, table, clearRelatedViews: Doc135CloseRelatedViews, suggestionCleanups: [], disposeSuggestions() { this.suggestionCleanups.forEach(dispose => dispose()); this.suggestionCleanups = []; } };
    window.DocuArchiGabineteApp = app;
    const viewportOwners = [];
    try {
        let owner = window;
        for (;;) { viewportOwners.push(owner); if (owner === owner.parent || !owner.frameElement) break; owner = owner.parent; }
    } catch (_) { /* Cross-origin hosts keep the local viewport fallback. */ }
    let lastViewportHeight = null;
    app.fitViewport = () => {
        let height = window.innerHeight, owner = window, top = 0, scale = 1;
        try {
            while (owner !== owner.parent && owner.frameElement) {
                const frame = owner.frameElement, bounds = frame.getBoundingClientRect();
                const factor = bounds.height / (frame.offsetHeight || bounds.height) || 1;
                top = bounds.top + frame.clientTop * factor + top * factor; scale *= factor;
                owner = owner.parent;
                height = Math.min(height, ((owner.visualViewport?.height || owner.innerHeight) - top) / scale);
            }
        } catch (_) { /* A different origin cannot expose its parent geometry. */ }
        height = Math.max(0, Math.floor(height));
        if (height === lastViewportHeight) { app.versionRead?.resize?.(); return; }
        lastViewportHeight = height;
        ['consulta_gabinete', 'doc135_detail', 'modal_option_search_gabinete', 'modal_version_document'].forEach(id => {
            const modal = document.getElementById(id);
            modal?.style.setProperty('--doc135-visible-height', height + 'px');
            modal?.classList.toggle('doc135-short-viewport', height < 400);
        });
        if (typeof table.resize === 'function') table.resize();
        app.versionRead?.resize?.();
    };
    const fitViewport = () => app.fitViewport();
    let viewportListening = false;
    const attachViewport = () => {
        if (!viewportListening) viewportOwners.forEach(owner => { owner.addEventListener('resize', fitViewport); owner.addEventListener('scroll', fitViewport, true); owner.visualViewport?.addEventListener('resize', fitViewport); });
        viewportListening = true; app.fitViewport();
    };
    app.disposeViewport = () => {
        viewportOwners.forEach(owner => { owner.removeEventListener('resize', fitViewport); owner.removeEventListener('scroll', fitViewport, true); owner.visualViewport?.removeEventListener('resize', fitViewport); });
        viewportListening = false;
    };
    window.addEventListener('pagehide', () => app.disposeViewport());
    window.addEventListener('pageshow', attachViewport);
    attachViewport();

    const childFocus = new Map();
    app.rememberChildFocus = (id, element) => {
        if (!element || typeof element.closest !== 'function') return;
        const menu = element.closest('.doc135-row-menu');
        const home = menu && Array.from(table.rowMenus).find(([, candidate]) => candidate === menu)?.[0];
        childFocus.set(id, { cabinet: state.cabinet, generation: state.generation, element: home?.querySelector('.doc135-more') || element });
    };
    const childSelector = '#modal_visor_migracion_documento,#modal_version_document,#modal_actualiza_indice_batch_gabinete_001';
    $(document).off('.doc135ChildView')
        .on('keydown.doc135ChildView', childSelector, event => { if (event.key === 'Escape') event.stopPropagation(); })
        .on('hidden.bs.modal.doc135ChildView', childSelector, function (event) {
            if (event.target !== this) return;
            const saved = childFocus.get(this.id); childFocus.delete(this.id);
            const parent = document.getElementById('consulta_gabinete');
            if (!parent?.classList.contains('show') || Array.from(document.querySelectorAll('.modal.show')).some(element => element !== parent)) return;
            document.body.classList.add('modal-open');
            const owner = $(parent).data('bs.modal');
            if (owner && typeof owner._enforceFocus === 'function') owner._enforceFocus();
            if (saved && saved.cabinet === state.cabinet && saved.generation === state.generation && state.phase === 'ready') {
                const target = saved.element;
                if (target.isConnected && !target.disabled && target.getClientRects().length) target.focus();
            } else if (!saved && state.phase === 'ready') document.getElementById(document.getElementById('doc135_search_controls').hidden ? 'doc135_toggle_search' : 'textBox_buequeda_general_gabinete').focus();
        });

    const input = document.getElementById('textBox_buequeda_general_gabinete');
    const searchControls = document.getElementById('doc135_search_controls');
    const searchToggle = document.getElementById('doc135_toggle_search');
    app.disposeGeneralSuggestions = () => {
        app.generalSuggestionCleanup?.();
        app.generalSuggestionCleanup = null;
    };
    app.setSearchCollapsed = collapsed => {
        const focusedInside = searchControls.contains(document.activeElement);
        if (collapsed) app.disposeGeneralSuggestions();
        searchControls.hidden = collapsed;
        document.getElementById('tool_bar_version_document').classList.toggle('doc135-search-collapsed', collapsed);
        searchToggle.setAttribute('aria-expanded', String(!collapsed));
        searchToggle.setAttribute('aria-label', collapsed ? 'Mostrar búsqueda' : 'Ocultar búsqueda');
        searchToggle.textContent = collapsed ? 'Mostrar' : 'Ocultar';
        if (collapsed && focusedInside) searchToggle.focus();
        if (!collapsed) app.bindGeneralSuggestions?.();
        table.resizeHandler();
    };
    // Dispose before pointer focus leaves the input: native change must not submit a draft.
    searchToggle.addEventListener('pointerdown', () => { if (!searchControls.hidden) app.disposeGeneralSuggestions(); });
    searchToggle.addEventListener('click', event => { event.preventDefault(); app.setSearchCollapsed(!searchControls.hidden); });
    searchControls.addEventListener('focusin', () => { if (!app.generalSuggestionCleanup && !searchControls.hidden) app.bindGeneralSuggestions?.(); });
    const draftChanged = () => {
        if (!state.cabinet || state.actionInFlight) return;
        state.invalidate(); state.criteria = null; state.page = 0; state.history.clear(); state.phase = 'idle'; app.clearRelatedViews(); table.clear(); table.message('El criterio cambió. Realice la búsqueda.'); table.updateControls();
    };
    input.addEventListener('input', draftChanged);
    input.addEventListener('keydown', event => {
        if (event.key !== 'Enter') return;
        event.preventDefault();
        EventSolicitaConsultaGeneralGabinete(input.value, 2).then(result => { if (result !== 'YES' && state.phase !== 'error') table.message(result, true); });
    });
    ['doc135_search_mode','doc135_search_field'].forEach(id => document.getElementById(id).addEventListener('change', draftChanged));
    $('#modal_option_search_gabinete').off('.doc135')
        .on('input.doc135 change.doc135', 'input,select,textarea', draftChanged)
        .on('hidden.bs.modal.doc135', () => {
            const parent = $('#consulta_gabinete');
            if (!parent.hasClass('show')) return;
            document.body.classList.add('modal-open');
            // Bootstrap 4 removes the document focus trap when the child modal closes.
            const modal = parent.data('bs.modal');
            if (modal && typeof modal._enforceFocus === 'function') modal._enforceFocus();
            document.getElementById('b_opcion_busqueda').focus();
        });
    $('#consulta_gabinete').off('hidden.bs.modal.doc135').on('hidden.bs.modal.doc135', () => { app.disposeSuggestions(); app.clearRelatedViews(); state.close(); table.clear(); table.updateControls(); });
    table.updateControls();
    return app;
}
