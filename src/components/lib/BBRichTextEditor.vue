<template>
  <div class="editor-wrapper">
    <div class="editor-toolbar">
      <button @click="toggleBold" v-if="toolbar.bold"><b>B</b></button>
      <button @click="toggleItalic" v-if="toolbar.italic">
        <i>I</i>
      </button>
      <button @click="toggleUnderline" v-if="toolbar.underline">
        <u>U</u>
      </button>
      <button @click="toggleLink" v-if="toolbar.link">
        <ApolloIcon icon="link" :size="16" />
      </button>
      <button @click="toggleBulletList" v-if="toolbar.bulletList">
        <ApolloIcon icon="unordered-list-2" :size="16" />
      </button>
      <button @click="toggleOrderedList" v-if="toolbar.orderedList">
        <ApolloIcon icon="ordered-list-1" :size="16" />
      </button>
    </div>

    <EditorContent v-if="editor" :editor="editor" class="editor-content" />

    <BubbleMenu
      v-if="editor"
      :editor="editor"
      :append-to="bubbleMenuAppendTo"
      :should-show="shouldShowLinkBubble"
      :options="bubbleMenuFloatingOptions"
      class="link-bubble-menu"
    >
      <div class="link-bubble-content">
        <ApolloInput
          v-model="linkUrl"
          type="url"
          placeholder="Enter link URL"
          @keydown.enter.prevent="applyLink"
          @change="applyLink"
        />
        <ApolloButton
          variant="secondary"
          @click="removeLink"
          state="warning"
          v-if="editor && editor.isActive('link')"
          >Remove</ApolloButton
        >
        <a
          href="#"
          @click.prevent="openLink"
          v-if="editor && editor.isActive('link')"
          >Open</a
        >
      </div>
    </BubbleMenu>
  </div>
</template>

<script setup>
import {
  ref,
  watch,
  defineProps,
  defineEmits,
  onMounted,
  onUnmounted,
} from 'vue';
import { Editor, EditorContent } from '@tiptap/vue-3';
import { BubbleMenu } from '@tiptap/vue-3/menus';
import StarterKit from '@tiptap/starter-kit';
import Placeholder from '@tiptap/extension-placeholder';

const props = defineProps({
  modelValue: {
    type: String,
    default: '',
  },
  placeholder: {
    type: String,
    default: 'Add your content here...',
  },
  toolbar: {
    type: Object,
    default: () => ({
      bold: true,
      italic: true,
      underline: true,
      link: true,
      bulletList: true,
      orderedList: true,
    }),
  },
});

const emit = defineEmits([
  'update:modelValue',
  'focus',
  'blur',
  'input',
  'change',
]);

const editor = ref(null);
const linkUrl = ref('');

/** Reparent menu to body so FloatingUI positioning is not clipped by .editor-wrapper overflow */
const bubbleMenuAppendTo =
  typeof document !== 'undefined' ? document.body : undefined;

function shouldShowLinkBubble({ editor: ed }) {
  return ed.isActive('link');
}

const bubbleMenuFloatingOptions = { strategy: 'fixed' };

watch(
  () => props.modelValue,
  (value) => {
    if (!editor.value) return;

    const current = editor.value.getHTML();

    if (value !== current) {
      editor.value.commands.setContent(value, false);
    }
  },
  { immediate: true }
);

onMounted(() => {
  editor.value = new Editor({
    extensions: [
      StarterKit.configure({
        link: {
          openOnClick: false,
          enableClickSelection: true,
          HTMLAttributes: {
            class: 'editor-link',
          },
        },
      }),
      Placeholder.configure({
        placeholder: props.placeholder,
      }),
    ],
    content: props.modelValue,
    onUpdate({ editor: ed }) {
      const html = ed.getHTML();
      emit('update:modelValue', html);
      emit('input', html);
      emit('change', html);
    },
    onFocus() {
      emit('focus');
    },
    onBlur() {
      emit('blur');
    },
  });
  editor.value.on('selectionUpdate', () => {
    if (editor.value?.isActive('link')) {
      linkUrl.value = editor.value.getAttributes('link').href || '';
    } else {
      linkUrl.value = '';
    }
  });
});

onUnmounted(() => {
  try {
    editor.value?.destroy();
    editor.value = null;
  } catch {
    // Editor may already be torn down
  }
});

const toggleBold = () => editor.value?.chain().focus().toggleBold().run();
const toggleItalic = () => editor.value?.chain().focus().toggleItalic().run();
const toggleUnderline = () =>
  editor.value?.chain().focus().toggleUnderline().run();
const toggleBulletList = () =>
  editor.value?.chain().focus().toggleBulletList().run();
const toggleOrderedList = () =>
  editor.value?.chain().focus().toggleOrderedList().run();
function toggleLink() {
  editor.value
    ?.chain()
    .focus()
    .toggleLink({
      href: linkUrl.value.trim(),
    })
    .run();
}

function applyLink() {
  const ed = editor.value;
  if (!ed) return;
  const url = linkUrl.value.trim();
  if (url) {
    ed.chain().focus().extendMarkRange('link').setLink({ href: url }).run();
  } else if (ed.isActive('link')) {
    ed.chain().focus().unsetLink().run();
  }
}

function removeLink() {
  editor.value?.chain().focus().unsetLink().run();
  linkUrl.value = '';
}

function openLink() {
  const ed = editor.value;
  if (!ed) return;
  const url = linkUrl.value.trim();
  if (url) {
    window.open(url, '_blank');
  }
}
</script>

<style scoped lang="scss">
.editor-wrapper {
  width: 100%;
  box-sizing: border-box;
  border: 1px solid #ccc;
  border-radius: 6px;
  min-width: 0;
  overflow-x: hidden;
}

.editor-toolbar {
  width: 100%;
  box-sizing: border-box;
  border-bottom: 1px solid #eee;
  padding: 8px;
}

.editor-toolbar button {
  margin-right: 6px;
}

.link-bubble-menu {
  display: flex;
  align-items: center;
  padding: 6px 8px;
  gap: 6px;
  background: #fff;
  border: 1px solid #e5e7eb;
  border-radius: 6px;
  box-shadow: 0 4px 6px -1px rgb(0 0 0 / 0.1);
}

.link-bubble-content {
  display: flex;
  align-items: center;
  gap: 6px;
  flex-wrap: wrap;
}

.editor-content {
  width: 100%;
  box-sizing: border-box;
  min-width: 0;
  padding: 10px;
  min-height: 150px;
  display: flex;
  flex-direction: column;

  ::v-deep(.ProseMirror) {
    min-height: 150px;
    flex: 1;
    outline: none;
    overflow-wrap: break-word;
    word-break: break-word;
  }

  ::v-deep(.ProseMirror-focused) {
    outline: none;
  }

  ::v-deep(.ProseMirror p.is-empty:first-child::before),
  ::v-deep(.ProseMirror .is-editor-empty:first-child::before) {
    content: attr(data-placeholder);
    float: left;
    color: #9ca3af;
    pointer-events: none;
    height: 0;
  }

  ::v-deep(.editor-link) {
    pointer-events: none; // prevent link from opening when clicking on it
  }

  ::v-deep(p) {
    margin-bottom: 0;
  }
}
</style>
