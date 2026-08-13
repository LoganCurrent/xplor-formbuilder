import { render, fireEvent, waitFor } from '@testing-library/vue';
import ApolloPagination from '@/components/lib/ApolloPagination.vue';

describe('ApolloPagination.vue', () => {
  const renderComponent = (props = {}) => {
    return render(ApolloPagination, {
      props,
    });
  };

  describe('rendering', () => {
    it('renders pagination when totalPages > 0', async () => {
      renderComponent({
        totalPages: 5,
        currentPage: 1,
      });

      await waitFor(() => {
        const pagination = document.querySelector('xpl-pagination');
        expect(pagination).toBeInTheDocument();
      });
    });

    it('does not render when totalPages is 0', () => {
      renderComponent({
        totalPages: 0,
      });

      const pagination = document.querySelector('xpl-pagination');
      expect(pagination).not.toBeInTheDocument();
    });

    it('does not render when no props provided', () => {
      renderComponent({});

      const pagination = document.querySelector('xpl-pagination');
      expect(pagination).not.toBeInTheDocument();
    });

    it('passes correct props to xpl-pagination', async () => {
      renderComponent({
        totalPages: 10,
        currentPage: 3,
        withPageControl: true,
        rowsPerPage: 25,
        rowsPerPageOptions: '10,25,50',
      });

      await waitFor(() => {
        const pagination = document.querySelector('xpl-pagination');
        expect(pagination).toBeInTheDocument();
        expect(pagination.getAttribute('total-pages')).toBe('10');
        expect(pagination.getAttribute('current-page')).toBe('3');
        expect(pagination.getAttribute('with-page-control')).toBe('true');
        expect(pagination.getAttribute('selected-rows-per-page')).toBe('25');
        expect(pagination.getAttribute('rows-per-page-options')).toBe(
          '10,25,50'
        );
      });
    });
  });

  describe('computedTotalPages', () => {
    it('uses totalPages when provided', async () => {
      renderComponent({
        totalPages: 7,
        totalItems: 100,
        rowsPerPage: 10,
      });

      await waitFor(() => {
        const pagination = document.querySelector('xpl-pagination');
        expect(pagination).toBeInTheDocument();
        expect(pagination.getAttribute('total-pages')).toBe('7');
      });
    });

    it('calculates pages from totalItems and rowsPerPage when totalPages is 0', async () => {
      renderComponent({
        totalPages: 0,
        totalItems: 100,
        rowsPerPage: 10,
      });

      await waitFor(() => {
        const pagination = document.querySelector('xpl-pagination');
        expect(pagination).toBeInTheDocument();
        expect(pagination.getAttribute('total-pages')).toBe('10');
      });
    });

    it('rounds up when totalItems is not evenly divisible by rowsPerPage', async () => {
      renderComponent({
        totalItems: 95,
        rowsPerPage: 10,
      });

      await waitFor(() => {
        const pagination = document.querySelector('xpl-pagination');
        expect(pagination).toBeInTheDocument();
        expect(pagination.getAttribute('total-pages')).toBe('10');
      });
    });

    it('calculates correctly with small dataset', async () => {
      renderComponent({
        totalItems: 5,
        rowsPerPage: 10,
      });

      await waitFor(() => {
        const pagination = document.querySelector('xpl-pagination');
        expect(pagination).toBeInTheDocument();
        expect(pagination.getAttribute('total-pages')).toBe('1');
      });
    });
  });

  describe('events', () => {
    it('emits pageChange event when page changes', async () => {
      const { emitted } = renderComponent({
        totalPages: 5,
        currentPage: 1,
      });

      await waitFor(() => {
        const pagination = document.querySelector('xpl-pagination.hydrated');
        expect(pagination).toBeInTheDocument();
      });

      const pagination = document.querySelector('xpl-pagination');
      const pageChangeEvent = new CustomEvent('pageChange', { detail: 3 });
      fireEvent(pagination, pageChangeEvent);
      await waitFor(() => {
        expect(emitted().pageChange).toBeTruthy();
        expect(emitted().pageChange[0][0]).toBe(3);
      });
    });

    it('emits rowsPerPageChange event when rows per page changes', async () => {
      const { emitted } = renderComponent({
        totalPages: 5,
        currentPage: 1,
        withPageControl: true,
        rowsPerPage: 10,
        rowsPerPageOptions: '10,25,50',
      });

      await waitFor(() => {
        const pagination = document.querySelector('xpl-pagination.hydrated');
        expect(pagination).toBeInTheDocument();
      });

      const pagination = document.querySelector('xpl-pagination');
      const rowsPerPageEvent = new CustomEvent('rowsPerPageChange', {
        detail: 25,
      });
      fireEvent(pagination, rowsPerPageEvent);

      await waitFor(() => {
        expect(emitted().rowsPerPageChange).toBeTruthy();
        expect(emitted().rowsPerPageChange[0][0]).toBe(25);
      });
    });
  });

  describe('withPageControl', () => {
    it('sets with-page-control attribute to false by default', async () => {
      renderComponent({
        totalPages: 5,
      });

      await waitFor(() => {
        const pagination = document.querySelector('xpl-pagination');
        expect(pagination).toBeInTheDocument();
        expect(pagination.getAttribute('with-page-control')).toBe('false');
      });
    });

    it('sets with-page-control attribute to true when enabled', async () => {
      renderComponent({
        totalPages: 5,
        withPageControl: true,
      });

      await waitFor(() => {
        const pagination = document.querySelector('xpl-pagination');
        expect(pagination).toBeInTheDocument();
        expect(pagination.getAttribute('with-page-control')).toBe('true');
      });
    });
  });
});
