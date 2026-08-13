import { isValidUrl, mergeTagPattern } from '@/utils/urlValidation';

export default {
  data() {
    return {
      redirectUrlError: '',
    };
  },
  methods: {
    validateRedirectUrl(value, redirectMergeTags = []) {
      if (!value) {
        this.redirectUrlError = '';
        return;
      }

      const isTypingMergeTag = value.includes('[%') && !value.endsWith('%]');
      if (isTypingMergeTag) {
        this.redirectUrlError = '';
        return;
      }

      const isMergeTag = mergeTagPattern.test(value);

      if (isMergeTag) {
        const identifier = value.substring(2, value.length - 2).trim();
        const mergeTag = redirectMergeTags.find(
          (tag) => tag.identifier === identifier
        );

        if (mergeTag && mergeTag.value) {
          if (!isValidUrl(mergeTag.value)) {
            this.redirectUrlError = 'Please enter a valid merge tag';
            return;
          }
        }
        // If merge tag not found or has no value, don't show error
        this.redirectUrlError = '';
      } else {
        if (!isValidUrl(value)) {
          this.redirectUrlError =
            'Your redirection url is not valid or merge tag is unknown.';
          return;
        }
        this.redirectUrlError = '';
      }
    },
  },
};
