class CheckoutFlowsMock {
  // checkout flow data for child account
  static get child() {
    return {
      id: 39605,
      uuid: '6c9cf8d1-7a58-4030-b071-fad580d57638',
      account_id: 2868,
      contact_list_id: 1271772,
      name: "Mark's Special",
      settings: {
        link: null,
        name: 'Credit - Drop In',
        email: 'tauren@tauren.com',
        phone: '8887776543',
        siteId: null,
        vanity: 'marks-special-nes',
        product: {
          id: 14502,
          name: 'Credit - Drop In',
          price: '23.99',
          description:
            'A standard credit that expires one year after date of purchase',
          is_discountable: true,
        },
        success: 'Thank you for your purchase!',
        contract: null,
        discount: null,
        redirect: false,
        saleType: 'credit',
        template: {
          'key-logo':
            'https://assets.brandbot.com/accounts/2868/3f5b309d-c371-4ac2-9c54-2aa54cbd85e3.jpeg',
          'key-logo-width': '200',
          'key-page-color': '#F3F7F9',
          'key-page-header-color': '#FFFFFF',
        },
        subdomain: 'taurfit',
        button_text: 'Buy now',
        description:
          'A standard credit that expires one year after date of purchase',
        navbar_logo:
          'https://assets.brandbot.com/accounts/2868/a1991ed5-5b71-4265-aca3-1f20545bf35e.png',
        button_color: '#BD4747',
        customerType: 'new',
        displayPrice: '15',
        isDiscounted: true,
        discount_code: 'CORAL',
        pricing_option: null,
        selectedTemplate: 12,
        isCustomStartDate: false,
        navbar_logo_width: '200px',
        shared_gateway_id: 52723,
        displayInclusiveTax: false,
        isChargedImmediately: true,
        logo: 'https://assets.brandbot.com/accounts/2868/3f5b309d-c371-4ac2-9c54-2aa54cbd85e3.jpeg',
      },
      published: 1,
      created_at: '2023-06-01 14:06:40',
      updated_at: '2023-06-08 19:39:28',
      deleted_at: null,
      subdomain: 'taurfit',
    };
  }

  // checkout flow data for hq account
  static get hq() {
    const checkoutFlowHQ = {
      id: 43135,
      uuid: 'c3e97a3d-9dcd-4604-97cc-902dbd49a417',
      account_id: 3494,
      contact_list_id: 1430249,
      name: 'PiyushHQ',
      settings: {
        email: 'tauren@brandbot.com',
        phone: null,
        siteId: null,
        vanity: 'piyushhq-Cag',
        template: {
          'key-logo':
            'https://assets.brandbot.com/accounts/3494/0bcf039c-348f-442c-9b67-80bb0abb832b.svg',
          'key-logo-width': '200',
          'key-page-color': '#F3F7F9',
          'key-page-header-color': '#FFFFFF',
        },
        subdomain: 'hqgrowth',
        navbar_logo:
          'https://assets.brandbot.com/accounts/3494/0bcf039c-348f-442c-9b67-80bb0abb832b.svg',
        button_color: '#2599FF',
        isPermissioned: true,
        selectedTemplate: 12,
        navbar_logo_width: '200px',
        selected_permissions: [],
        permission_mappings: [
          {
            id: 77477,
            name: 'bt test 4',
          },
          {
            id: 77478,
            name: 'bt test push to child',
          },
          {
            id: 77481,
            name: 'child push 2',
          },
          {
            id: 77488,
            name: 'test 11',
          },
          {
            id: 77471,
            name: 'btan new modal',
          },
        ],
        logo: 'https://assets.brandbot.com/accounts/3494/0bcf039c-348f-442c-9b67-80bb0abb832b.svg',
      },
      published: 1,
      created_at: '2025-03-18 09:15:45',
      updated_at: '2025-03-20 09:30:26',
      deleted_at: null,
      access: 'STANDARD',
      parent_checkoutflow_id: null,
      subdomain: 'hqgrowth',
    };
    return checkoutFlowHQ;
  }

  // HQ sync child accounts data for Access Management
  static get hqSyncChilds() {
    const accounts = {
      per_page: '10',
      total: 2,
      current_page: 1,
      last_page: 1,
      next_page_url: '',
      data: [
        {
          account_id: 26512,
          account_uuid: '4040ec62-7349-458d-b164-a9846b831fad',
          account_name: 'bt new new',
          checkoutflow_id: 43135,
          checkoutflow_uuid: 'c3e97a3d-9dcd-4604-97cc-902dbd49a417',
          checkoutflow_name: 'PiyushHQ',
          contact_list_id: 827171,
          access: 'STANDARD',
          status: true,
          settings: {
            name: null,
            email: 'tauren+2@brandbot.com',
            phone: null,
            siteId: null,
            vanity: 'bt-new-new-7Tt',
            product: {
              id: 14694,
              name: '3 Pack',
              price: '70.00',
              description: 'Three standard credits',
              is_discountable: true,
            },
            contract: null,
            discount: null,
            saleType: 'credit',
            template: {
              'key-logo':
                'https://assets.brandbot.com/accounts/3495/30d58c91-d79c-4613-9afd-48a4e021f001.jpeg',
              'key-logo-width': '200',
              'key-page-color': '#F3F7F9',
              'key-page-header-color': '#FFFFFF',
            },
            subdomain: 'bb-mt-staging-eh',
            button_text: 'Buy now',
            description: null,
            navbar_logo:
              'https://assets.brandbot.com/accounts/3495/30d58c91-d79c-4613-9afd-48a4e021f001.jpeg',
            button_color: '#BF2A2A',
            customerType: 'new',
            displayPrice: null,
            isDiscounted: false,
            discount_code: null,
            pricing_option: null,
            selectedTemplate: 12,
            isCustomStartDate: false,
            navbar_logo_width: '200px',
            shared_gateway_id: 53203,
            displayInclusiveTax: false,
            isChargedImmediately: true,
          },
          created_at: '2022-08-12 15:33:17',
          updated_at: '2022-08-12 16:49:27',
          amount: 0,
        },
        {
          account_id: 3495,
          account_uuid: 'e0b085c2-a934-4511-9b61-1dd6db3008cc',
          account_name: 'Xplor Growth-East Hampton',
          checkoutflow_id: 43135,
          checkoutflow_uuid: 'c3e97a3d-9dcd-4604-97cc-902dbd49a417',
          checkoutflow_name: 'PiyushHQ',
          contact_list_id: 1431661,
          access: 'STANDARD',
          status: false,
          settings: {
            link: null,
            name: 'Test',
            email: 'dev+staging@brandbot.com',
            phone: '123456',
            siteId: null,
            vanity: 'bbe-4386-kuQ',
            success: 'Thank you for your purchase!',
            redirect: false,
            template: {
              'key-logo':
                'https://assets.brandbot.com/accounts/3494/0bcf039c-348f-442c-9b67-80bb0abb832b.svg',
              'key-logo-width': '200',
              'key-page-color': '#F3F7F9',
              'key-page-header-color': '#FFFFFF',
            },
            merge_tag: {
              id: 108897,
              uuid: 'a69b7065-6006-4d37-b1f6-6ea2c92567c5',
              identifier: 'bbe-4386_qa_url',
            },
            subdomain: 'east-hampton',
            button_text: 'Buy now',
            description: 'Test',
            navbar_logo:
              'https://assets.brandbot.com/accounts/3494/0bcf039c-348f-442c-9b67-80bb0abb832b.svg',
            button_color: '#FE05D2',
            displayPrice: null,
            selectedTemplate: 12,
            navbar_logo_width: '200px',
          },
          created_at: '2025-04-11 09:10:43',
          updated_at: '2025-04-11 09:12:32',
          amount: null,
        },
      ],
    };
    return accounts;
  }

  static get syncStatus() {
    return {
      initialized_at: '2022-08-12 15:31:05',
      started_at: '2022-08-12 15:33:17',
      completed_at: null,
      success: [1, 2, 3, 4],
      failed: [5, 6],
      total: [1, 2, 3, 4, 5, 6, 7, 8, 9, 10],
      hq_account_id: '',
      checkoutflow_id: '',
    };
  }
}

export default CheckoutFlowsMock;
