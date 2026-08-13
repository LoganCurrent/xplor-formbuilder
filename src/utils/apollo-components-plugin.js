import ApolloBadge from '@/components/lib/ApolloBadge.vue';
import ApolloButton from '@/components/lib/ApolloButton.vue';
import ApolloCheckbox from '@/components/lib/ApolloCheckbox.vue';
import ApolloConfirmPlugin from '@/utils/apollo-confirm-plugin';
import ApolloChoicelist from '@/components/lib/ApolloChoicelist.vue';
import ApolloDropdown from '@/components/lib/ApolloDropdown.vue';
import ApolloDropdownOption from '@/components/lib/ApolloDropdownOption.vue';
import ApolloFilterableSelect from '@/components/lib/ApolloFilterableSelect.vue';
import ApolloIcon from '@/components/lib/ApolloIcon.vue';
import ApolloInput from '@/components/lib/ApolloInput.vue';
import ApolloInputColor from '@/components/lib/ApolloInputColor.vue';
import ApolloInputDate from '@/components/lib/ApolloInputDate.vue';
import ApolloInputFile from '@/components/lib/ApolloInputFile.vue';
import ApolloInputTime from '@/components/lib/ApolloInputTime.vue';
import ApolloLoadingPlugin from '@/utils/apollo-loading-plugin';
import ApolloMessagePlugin from '@/utils/apollo-message-plugin';
import ApolloModal from '@/components/lib/ApolloModal.vue';
import ApolloNumberInput from '@/components/lib/ApolloNumberInput.vue';
import ApolloPopover from '@/components/lib/ApolloPopover.vue';
import ApolloPromptPlugin from '@/utils/apollo-prompt-plugin';
import ApolloRadio from '@/components/lib/ApolloRadio.vue';
import ApolloSelect from '@/components/lib/ApolloSelect.vue';
import ApolloTab from '@/components/lib/ApolloTab.vue';
import ApolloTabPanel from '@/components/lib/ApolloTabPanel.vue';
import ApolloTabs from '@/components/lib/ApolloTabs.vue';
import ApolloToggle from '@/components/lib/ApolloToggle.vue';
import ApolloTooltip from '@/components/lib/ApolloTooltip.vue';
import BbCard from '@/components/lib/BbCard.vue';
import BBForm from '@/components/lib/BBForm.vue';
import BBFormItem from '@/components/lib/BBFormItem.vue';
import BrandbotTable from '@/components/lib/ApolloTable/BrandbotTable.vue';
import BrandbotTableColumn from '@/components/lib/ApolloTable/BrandbotTableColumn.vue';
import BrandbotTableCell from '@/components/lib/ApolloTable/BrandbotTableCell.vue';
import BBLoader from '@/components/lib/BBLoader.vue';
import BBRichTextEditor from '@/components/lib/BBRichTextEditor.vue';
import CustomAlert from '@/components/lib/CustomAlert.vue';
import clickAway from '@/utils/v-click-away';
import xplLoadingDirective from '@/components/lib/XplLoadingDirective';

/**
 * Apollo components plugin. Compatible with Vue 3.
 * - Vue 3: install(app, options) – app is the application instance
 */
export default {
  install(appOrVue, options) {
    const api = appOrVue;
    api.component('ApolloBadge', ApolloBadge);
    api.component('ApolloButton', ApolloButton);
    api.component('ApolloCheckbox', ApolloCheckbox);
    api.component('ApolloChoicelist', ApolloChoicelist);
    api.component('ApolloDropdown', ApolloDropdown);
    api.component('ApolloDropdownOption', ApolloDropdownOption);
    api.component('ApolloFilterableSelect', ApolloFilterableSelect);
    api.component('ApolloIcon', ApolloIcon);
    api.component('ApolloInput', ApolloInput);
    api.component('ApolloInputColor', ApolloInputColor);
    api.component('ApolloInputDate', ApolloInputDate);
    api.component('ApolloInputFile', ApolloInputFile);
    api.component('ApolloInputTime', ApolloInputTime);
    api.component('ApolloModal', ApolloModal);
    api.component('ApolloNumberInput', ApolloNumberInput);
    api.component('ApolloPopover', ApolloPopover);
    api.component('ApolloRadio', ApolloRadio);
    api.component('ApolloSelect', ApolloSelect);
    api.component('ApolloTab', ApolloTab);
    api.component('ApolloTabPanel', ApolloTabPanel);
    api.component('ApolloTabs', ApolloTabs);
    api.component('ApolloToggle', ApolloToggle);
    api.component('ApolloTooltip', ApolloTooltip);
    api.component('BbCard', BbCard);
    api.component('BBForm', BBForm);
    api.component('BBFormItem', BBFormItem);
    api.component('BrandbotTable', BrandbotTable);
    api.component('BrandbotTableColumn', BrandbotTableColumn);
    api.component('BrandbotTableCell', BrandbotTableCell);
    api.component('CustomAlert', CustomAlert);
    api.component('BBLoader', BBLoader);
    api.component('BBRichTextEditor', BBRichTextEditor);
    api.directive('loading', xplLoadingDirective);
    api.directive('click-away', clickAway);
    api.use(ApolloConfirmPlugin, options);
    api.use(ApolloLoadingPlugin, options);
    api.use(ApolloMessagePlugin, options);
    api.use(ApolloPromptPlugin, options);
  },
};
