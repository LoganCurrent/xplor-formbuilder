<template>
  <div>
    <BuildTextBlock
      v-if="currentElement.tagName === 'mj-text'"
      :currentElementProp="currentElement"
    />
    <BuildButtonBlock
      v-if="currentElement.tagName === 'mj-button'"
      :currentElementProp="currentElement"
    />
    <BuildImageBlock
      v-if="currentElement.tagName === 'mj-image'"
      :currentElementProp="currentElement"
    />
    <BuildWrapperBlock
      v-if="currentElement.tagName === 'mj-wrapper'"
      :currentElementProp="currentElement"
    />
    <BuildDividerBlock
      v-if="
        currentElement.tagName === 'mj-divider' &&
        currentElement.attributes['css-class'].indexOf('mj-spacer') === -1
      "
      :currentElementProp="currentElement"
    />
    <BuildSpacerBlock
      v-if="
        currentElement.tagName === 'mj-divider' &&
        currentElement.attributes['css-class'].indexOf('mj-spacer') > -1
      "
      :currentElementProp="currentElement"
    />
    <BuildSocialBlock
      v-if="currentElement.tagName === 'mj-social'"
      :currentElementProp="currentElement"
    />
  </div>
</template>
<script>
import BuildTextBlock from '@/components/FullEmailEditor/EditBlocks/BuildTextBlock.vue';
import BuildButtonBlock from '@/components/FullEmailEditor/EditBlocks/BuildButtonBlock.vue';
import BuildImageBlock from '@/components/FullEmailEditor/EditBlocks/BuildImageBlock.vue';
import BuildWrapperBlock from '@/components/FullEmailEditor/EditBlocks/BuildWrapperBlock.vue';
import BuildDividerBlock from '@/components/FullEmailEditor/EditBlocks/BuildDividerBlock.vue';
import BuildSpacerBlock from '@/components/FullEmailEditor/EditBlocks/BuildSpacerBlock.vue';
import BuildSocialBlock from '@/components/FullEmailEditor/EditBlocks/BuildSocialBlock.vue';

export default {
  props: ['currentElement'],
  components: {
    BuildTextBlock,
    BuildButtonBlock,
    BuildImageBlock,
    BuildWrapperBlock,
    BuildDividerBlock,
    BuildSpacerBlock,
    BuildSocialBlock,
  },
  data() {
    return {};
  },
  filters: {
    blockName(name) {
      if (name === 'mj-text') {
        return 'Text Block';
      }

      return name;
    },
  },
};
</script>
<style lang="scss" scoped>
.block-name {
  padding-top: 1rem;
  padding-bottom: 1rem;
  text-align: center;
  font-size: 12px;
  font-weight: 700;
  color: rgb(0, 21, 42);
}
</style>
