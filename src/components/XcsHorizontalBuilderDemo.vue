<template>
  <div class="xcs-builder-demo" v-loading="loading">
    <div class="json-state" v-if="audience">
      <h4>Previously Created Audience:</h4>
      <pre>{{ JSON.stringify(audience, null, 2) }}</pre>
    </div>

    <xcs-horizontal-builder
      v-if="idToken"
      :token.prop="idToken"
      :accountId.prop="accountId"
      :audienceId.prop="audienceId"
      @audienceCreated="onAudienceCreated"
      ref="horizontalBuilderInstance"
    >
    </xcs-horizontal-builder>

    <div class="external-criteria-editor">
      <h4>External Criteria (JSON)</h4>
      <p class="external-criteria-help">
        Edit the JSON below and click Apply to pass it to the builder as
        <code>externalCriteria</code>.
      </p>
      <ApolloInput
        multiline
        v-model="externalCriteriaInput"
        placeholder="Enter externalCriteria JSON"
        style="width: 100%"
      />
      <div class="external-criteria-actions">
        <ApolloButton variant="primary" @click="applyExternalCriteria">
          Apply
        </ApolloButton>
        <span v-if="externalCriteriaApplied" class="external-criteria-applied">
          Applied
        </span>
      </div>
      <p v-if="externalCriteriaError" class="external-criteria-error">
        {{ externalCriteriaError }}
      </p>
    </div>
  </div>
</template>

<script setup>
import { onMounted, ref } from 'vue';
import store from '@/store';
import { generateCognitoIdToken } from '@/api';
import ApolloInput from '@/components/lib/ApolloInput.vue';
import ApolloButton from '@/components/lib/ApolloButton.vue';

const getAccountId = () => {
  const metadata = JSON.parse(store.getters.contextAccount.metadata);
  return metadata.internal_account_id;
};
const accountId = getAccountId();
const idToken = ref(null);
const audience = ref(null);
const audienceId = ref(null);
const loading = ref(true);
const horizontalBuilderInstance = ref(null);

const onAudienceCreated = (event) => {
  audience.value = event.detail[0];
  localStorage.setItem('xcs-cdp-audience', JSON.stringify(audience.value));
  audienceId.value = audience.value.audience_id;
  console.log('@audienceCreated:', { ...audience.value });
};

const loadPreviouslyCreatedAudience = () => {
  const savedAudience = localStorage.getItem('xcs-cdp-audience');
  if (savedAudience) {
    audience.value = JSON.parse(savedAudience);
    audienceId.value = audience.value.audience_id;
  }
};

const externalCriteriaExample = [
  {
    operator: 'AND',
    conditions: [
      {
        path_to_property: 'event.type',
        operator: 'equals',
        value: 'com.xplortechnologies.growth.forms_service.response.received',
      },
      {
        path_to_property: 'event.properties.form_uuid',
        operator: 'equals',
        value: '6cdcf55b-e07b-405d-8506-9dd1a16fb95d',
      },
    ],
  },
];

const externalCriteriaInput = ref(
  JSON.stringify(externalCriteriaExample, null, 2)
);
const externalCriteriaError = ref('');
const externalCriteriaApplied = ref(false);

const applyExternalCriteria = () => {
  externalCriteriaError.value = '';
  externalCriteriaApplied.value = false;

  if (!horizontalBuilderInstance.value) {
    externalCriteriaError.value =
      'Builder is not ready yet. Wait for it to load, then try again.';
    return;
  }

  let parsed;
  try {
    parsed = JSON.parse(externalCriteriaInput.value);
  } catch {
    externalCriteriaError.value =
      'Invalid JSON. Check the syntax and try again.';
    return;
  }

  if (parsed == null || typeof parsed !== 'object') {
    externalCriteriaError.value =
      'externalCriteria must be a JSON object or array.';
    return;
  }

  horizontalBuilderInstance.value.externalCriteria = parsed;
  externalCriteriaApplied.value = true;
};

/**
 * for now, we don't want to globally register the xcs-horizontal-builder component,
 * So we are dynamically importing and registering it during runtime.
 */
async function loadHorizontalBuilder() {
  if (customElements.get('xcs-horizontal-builder')) {
    return;
  }
  const baseURL = 'https://xplor.github.io/xcs-horizontal-builder';
  const link = document.createElement('link');
  link.rel = 'stylesheet';
  link.href = `${baseURL}/xcs-horizontal-builder.css`;
  document.head.appendChild(link);
  const conditionModule = await import(`${baseURL}/xcs-horizontal-builder.js`);
  conditionModule.register();
}

onMounted(async () => {
  loading.value = true;
  loadPreviouslyCreatedAudience();
  await loadHorizontalBuilder();
  idToken.value = await generateCognitoIdToken();
  loading.value = false;
});
</script>

<style scoped>
.xcs-builder-demo {
  display: flex;
  flex-direction: column;
  gap: 2rem;
  padding: 2rem;
}

.loader {
  width: 16px;
  height: 16px;
  border: 2px solid rgba(255, 255, 255, 0.3);
  border-top-color: white;
  border-radius: 50%;
  animation: spin 0.6s linear infinite;
}

@keyframes spin {
  to {
    transform: rotate(360deg);
  }
}

.json-state {
  background-color: #f8f8f8;
  border-radius: 4px;
  padding: 0.5rem;
  font-size: 0.85rem;
}

.json-state h4,
.external-criteria-editor h4 {
  margin: 0.5rem 0;
  font-size: 0.9rem;
  color: #606266;
}

.external-criteria-editor {
  display: flex;
  flex-direction: column;
  gap: 0.75rem;

  :deep(textarea) {
    min-height: 300px;
    overflow: auto;
  }
}

.external-criteria-help {
  margin: 0;
  font-size: 0.85rem;
  color: #606266;
}

.external-criteria-actions {
  display: flex;
  align-items: center;
  gap: 0.75rem;
}

.external-criteria-applied {
  font-size: 0.85rem;
  color: #2e7d32;
}

.external-criteria-error {
  margin: 0;
  font-size: 0.85rem;
  color: #c62828;
}

pre {
  margin: 0 0 1rem 0;
  white-space: pre-wrap;
  word-break: break-word;
  max-height: 150px;
  overflow: auto;
  background-color: #f1f1f1;
  padding: 0.5rem;
  border-radius: 4px;
}
</style>
