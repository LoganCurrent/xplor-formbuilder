<template>
  <transition name="fade">
    <div class="modal show" style="display: block">
      <div class="modal-dialog">
        <div class="modal-content">
          <div class="modal-header">
            <span></span>
            Image Editor
            <div class="btn-close-wrapper" @click.stop="closeModal">
              <ApolloIcon icon="xmark" />
            </div>
          </div>
          <div class="modal-body">
            <div id="image-editor"></div>
          </div>
        </div>
      </div>
    </div>
  </transition>
</template>
<script>
import ImageEditor from 'tui-image-editor';
import EventBus from '@/event-bus';

export default {
  data() {
    return {
      editor: null,
      useDefaultUI: true,
      options: {
        cssMaxWidth: 700,
        cssMaxHeight: 500,
      },
    };
  },
  mounted() {
    this.editor = new ImageEditor(document.querySelector('#image-editor'), {
      cssMaxWidth: 700,
      cssMaxHeight: 500,
      selectionStyle: {
        cornerSize: 20,
        rotatingPointOffset: 70,
      },
    });

    this.editor.loadImageFromURL(
      'https://assets.brandbot.com/public/brandbot-mark.png',
      'mark'
    );
  },
  methods: {
    closeModal() {
      EventBus.$emit('image_editor.close');
    },
  },
};
</script>
<style lang="scss" scoped>
.modal-dialog {
  max-width: none;
}

.modal .modal-content .modal-body {
  width: 100vw;
  height: 75vh;
  max-height: none;
}
</style>
