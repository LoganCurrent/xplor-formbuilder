<template>
  <transition fade="modal">
    <div class="modal show" style="display: block">
      <div class="modal-dialog">
        <div class="modal-content">
          <div class="header">
            Insert an Image
            <div class="btn-close-wrapper" @click.stop="closeModal">
              <ApolloIcon icon="xmark" />
            </div>
          </div>
          <div class="assets-container">
            <div class="assets-sidebar">
              <h6>Asset Folders</h6>
              <div>
                <div
                  :class="{ folder: true, selected: path === '' }"
                  @click="selectFolder('')"
                >
                  Unfiled
                </div>
                <div
                  :class="{ folder: true, selected: path === '*' }"
                  @click="selectFolder('*')"
                >
                  All
                </div>
                <div
                  :class="{ folder: true, selected: folder === path }"
                  v-for="folder in folders"
                  :key="folder"
                  @click.prevent="selectFolder(folder)"
                >
                  {{ folder }}
                  <ApolloIcon
                    icon="circle-xmark"
                    :size="16"
                    @click.stop="deleteFolder(folder)"
                  />
                </div>
              </div>
              <a href="#" @click="new_folder_modal = !new_folder_modal"
                >Add New Folder</a
              >
              <NewFolderModal v-if="new_folder_modal" />
            </div>
            <div class="assets-inner">
              <form @submit.prevent>
                <div class="input-group">
                  <span class="input-group-addon">
                    <ApolloIcon icon="magnifier" :size="16" />
                  </span>
                  <input
                    type="search"
                    name="query"
                    v-model.trim="query"
                    class="form-control"
                    placeholder="Search"
                  />
                </div>
                <div class="buttons">
                  <button
                    type="button"
                    class="xpl-button xpl-button--secondary xpl-button--warning"
                    v-if="selectedFiles.length"
                    @click="deleteImages"
                  >
                    Delete
                  </button>
                  <div
                    class="dropdown"
                    v-if="selectedFiles.length && folders.length"
                  >
                    <button
                      type="button"
                      class="xpl-button xpl-button--secondary dropdown-toggle"
                      @click="moving_dropdown = !moving_dropdown"
                    >
                      Move To
                    </button>
                    <div
                      :class="{ 'dropdown-menu': true, show: moving_dropdown }"
                    >
                      <a
                        class="dropdown-item"
                        href="#"
                        v-for="folder in folders"
                        :key="folder"
                        @click.prevent="moveImagesTo(folder)"
                        >{{ folder }}</a
                      >
                    </div>
                  </div>
                  <div>
                    <input
                      type="file"
                      accept="image/*"
                      id="image_file"
                      ref="image_file"
                      class="input-file"
                      @change="fileUpload($event)"
                    />
                    <label for="image_file" ref="image_file_label">
                      Upload
                    </label>
                  </div>
                </div>
              </form>
              <div class="files">
                <div
                  class="card"
                  v-for="file in filteredCurrentFiles"
                  :key="file.uuid"
                >
                  <div class="card-body">
                    <div class="select">
                      <ApolloCheckbox v-model="file.selected" />
                    </div>
                    <a
                      :href="
                        'https://assets.brandbot.com/accounts/' +
                        file.account_id +
                        '/' +
                        file.url
                      "
                      target="_blank"
                    >
                      <div
                        class="thumbnail"
                        :style="
                          'background-image: url(https://assets.brandbot.com/accounts/' +
                          file.account_id +
                          '/' +
                          file.url +
                          ');'
                        "
                      ></div>
                    </a>
                    <div class="file-info">
                      <div class="name">{{ file.name }}</div>
                      <div class="details">
                        {{ $filters.humanDate(file.created_at) }} |
                        <abbr title="Image Width">{{
                          file.img_width || '?'
                        }}</abbr>
                        x
                        <abbr title="Image Height">{{
                          file.img_height || '?'
                        }}</abbr>
                        px
                        <div v-if="inAFolder(file.url)">
                          <ApolloIcon icon="folder-2" :size="16" />
                          {{ inAFolder(file.url) }}
                        </div>
                      </div>
                    </div>
                    <div class="select-btn">
                      <button
                        type="button"
                        class="xpl-button xpl-button--secondary"
                        @click.stop="selectImage(file)"
                      >
                        Select
                      </button>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  </transition>
</template>
<script>
import EventBus from '@/event-bus';
import * as api from '@/api';
import NewFolderModal from '@/components/Account/Assets/NewFolderModal.vue';

export default {
  components: {
    NewFolderModal,
  },
  data() {
    return {
      moving_dropdown: false,
      new_folder_modal: false,
      query: '',
      image: null,
      tabs: {
        media: true,
        saved_links: false,
      },
      folders: [],
      current_files: [],
      path: '',
    };
  },
  created() {
    this.fetchAssetImages();

    EventBus.$on('new_folder_modal.close', () => {
      this.new_folder_modal = false;
    });

    EventBus.$on('assets.refresh', () => {
      this.fetchAssetImages();
    });
  },
  computed: {
    filteredCurrentFiles() {
      if (this.query.length) {
        return this.current_files.filter(
          (f) =>
            f.name.toLowerCase().indexOf(this.query.toLowerCase()) > -1 ||
            f.url.toLowerCase().indexOf(this.query.toLowerCase()) > -1
        );
      }

      return this.current_files;
    },
    selectedFiles() {
      return this.current_files.filter((f) => f.selected);
    },
  },
  methods: {
    closeModal() {
      EventBus.$emit('asset_browser.close');
    },
    selectImage(file) {
      const url = `https://assets.brandbot.com/accounts/${file.account_id}/${file.url}`;
      EventBus.$emit('asset_browser.select', url);
      this.$nextTick(() => {
        this.closeModal();
      });
    },
    inAFolder(url) {
      if (url.indexOf('/') > -1) {
        return url.split('/')[0];
      }

      return false;
    },
    fetchAssetImages() {
      api
        .getAssetImages(this.path)
        .then((response) => {
          this.folders = response.folders;
          this.current_files = response.current_files;
        })
        .catch((err) => {
          this.$message({ type: 'error', message: err });
        });
    },
    fileUpload(event) {
      const target = event.srcElement || event.target;
      const originalInner = this.$refs.image_file_label.innerHTML;

      if (!target.files.length) {
        return;
      }

      this.$refs.image_file_label.innerHTML = 'Loading...';
      target.disabled = true;
      const file = target.files[0];

      // eslint-disable-next-line
      if (!confirm(`Are you sure you want to upload ${file.name}?`)) {
        this.$refs.image_file_label.innerHTML = originalInner;
        target.disabled = false;
        return;
      }

      this.image = file;

      const formData = new FormData();
      formData.append('type', 'image');
      formData.append('image_file', this.image, this.image.name);

      api
        .uploadAssetImage(formData, this.path)
        .then((response) => {
          this.$message({ type: 'success', message: response.message });

          this.image = null;
          this.$refs.image_file_label.innerHTML = originalInner;
          target.disabled = false;

          this.fetchAssetImages();
        })
        .catch((err) => {
          this.$message({ type: 'error', message: err });
        });
    },
    selectFolder(path) {
      this.path = path;
      this.fetchAssetImages();
    },
    deleteImages() {
      // eslint-disable-next-line
      if (
        !confirm(
          `Are you sure you want to delete ${this.selectedFiles.length} images?`
        )
      ) {
        return;
      }

      const payload = {
        type: 'image',
        images: this.selectedFiles.map((f) => f.uuid),
      };

      api
        .deleteAssets(payload)
        .then((response) => {
          this.$message({ type: 'success', message: response.message });
          this.fetchAssetImages();
        })
        .catch((err) => {
          this.$message({ type: 'error', message: err });
        });
    },
    deleteFolder(folder) {
      // eslint-disable-next-line
      if (
        !confirm(
          'Are you sure you want to delete this folder? It will delete all images in it. This is not reversible.'
        )
      ) {
        return;
      }

      const payload = {
        type: 'folder',
        folder,
      };

      api
        .deleteAssets(payload)
        .then((response) => {
          this.$message({ type: 'success', message: response.message });
          this.fetchAssetImages();
          this.path = '';
        })
        .catch((err) => {
          this.$message({ type: 'error', message: err });
        });
    },
    moveImagesTo(folder) {
      // eslint-disable-next-line
      if (
        !confirm(
          `Are you sure you want to move ${this.selectedFiles.length} images to "${folder}?`
        )
      ) {
        return;
      }

      const payload = {
        images: this.selectedFiles.map((f) => f.uuid),
        target: folder,
      };

      api
        .moveImages(payload)
        .then((response) => {
          this.$message({ type: 'success', message: response.message });
          this.fetchAssetImages();
          this.path = '';
        })
        .catch((err) => {
          this.$message({ type: 'error', message: err });
        });
    },
  },
};
</script>
<style lang="scss" scoped>
.modal-dialog {
  margin: 0;
  max-width: 100%;
  max-height: 100%;
  width: 100%;
  height: 100%;
}

.modal-content {
  display: block;
  border-radius: 0;
  width: 100%;
  height: 100%;
  max-width: 100%;
  max-height: 100%;
  background-color: var(--xpl-color-gray-400);
}

.header {
  z-index: 3;
  width: 100%;
  height: 3rem;
  background-color: #ffffff;
  padding-left: 1.5rem;
  padding-right: 1.5rem;
  padding-top: 1rem;
  padding-bottom: 1rem;
  display: flex;
  align-items: center;
  justify-content: space-between;
  color: rgb(29, 54, 75);
  font-size: 1.625rem;
  line-height: 2rem;
}

.assets-container {
  display: flex;
  justify-content: flex-start;
  align-items: flex-start;
  padding: 0;
  margin: 0;
}

.assets-sidebar {
  margin-top: 1px;
  height: 100vh;
  background-color: #fff;
  width: 16rem;
  min-width: 16rem;
  position: fixed;
  padding-top: 1.5rem;
  padding-left: 1.75rem;
  padding-right: 1.75rem;
  padding-bottom: 10rem;
  overflow-y: scroll;
  z-index: 3;
}

.assets-sidebar h6,
.assets-sidebar a {
  font-size: 0.75rem;
}

.folder {
  padding: 0.5rem 0.375rem;
  font-size: 0.875rem;
  line-height: 1.25rem;
  color: #1d364b;
  cursor: pointer;
  display: flex;
  justify-content: space-between;
  align-items: center;
  transition: all 150ms ease-in-out;
}

.folder :deep(xpl-icon) {
  color: red;
  opacity: 0;
  pointer-events: none;
  transition: all 150ms ease-in-out;
}

.folder:hover,
.folder.selected {
  background-color: var(--xpl-color-secondary-bg-lm);
}

.folder:hover :deep(xpl-icon) {
  pointer-events: all;
  opacity: 1;
}

.folder:first-child {
  margin-top: 1rem;
}

.folder:last-child {
  margin-bottom: 1rem;
}

.assets-inner {
  width: 100%;
  height: calc(100vh - 4rem);
  overflow-y: scroll;
  padding-top: 1.5rem;
  padding-left: calc(17rem + 1.5rem);
  padding-right: 1.5rem;
}

form {
  display: flex;
  justify-content: space-between;
  align-items: flex-start;
}

form .buttons {
  display: flex;
  align-items: flex-start;
  justify-content: space-between;
}

form .buttons button {
  margin-right: 0.5rem;
}

form .buttons button:last-child {
  margin-right: 0;
}

.files {
  margin-top: 1rem;
}

.files .card {
  margin-bottom: 1rem;
}

.files .card-body {
  display: flex;
  align-items: center;
  justify-content: flex-start;
  padding-left: 0.875rem;
}

.files .card-body .select-btn {
  margin-left: auto;
  opacity: 0;
  transition: all 150ms ease-in-out;
}

.files .card-body:hover .select-btn {
  opacity: 1;
}

.thumbnail {
  width: 64px;
  height: 64px;
  /*border: 1px solid #979797;*/
  background-repeat: no-repeat;
  background-position: center;
  background-size: contain;
  /*background-color: #d8d8d8;*/
  margin-right: 1rem;
  margin-left: 0.625rem;
}

.file-info .name {
  font-size: 0.75rem;
  font-weight: 700;
  line-height: 1.25rem;
  color: #1d364b;
}

.file-info .details {
  font-size: 0.75rem;
  font-weight: 700;
  line-height: 1.25rem;
  color: #8b9bac;
}

.input-file + label {
  font-family: 'Muli';
  background-color: #55bef2;
  border: 1px solid #55bef2;
  color: white;
  border-radius: 6px;
  font-size: 0.875rem;
  font-weight: 500;
  line-height: 1.43;
  padding-top: 0.375rem;
  padding-bottom: 0.375rem;
  padding-left: 1rem;
  padding-right: 1rem;
  outline: none;
}
</style>
