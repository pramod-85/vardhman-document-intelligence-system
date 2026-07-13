/**
 * @file
 * ManageLEI Website - Standalone JavaScript.
 *
 * Handles scroll animations, audience tab switching, and brochure dropdown.
 * No jQuery dependency — uses vanilla JavaScript only.
 */

(function () {
  'use strict';

  /* ========== AUDIENCE TAB DATA ========== */

  var audienceData = {
    features: {
      'Banks & NBFCs': [
        { icon: 'verified', title: 'Stay Market-Ready', desc: 'Missed LEI renewals can block financial transactions.' },
        { icon: 'visibility', title: 'Central Oversight', desc: 'Bring the LEI across all business entities, subsidiaries, and custodians into one smart view.' },
        { icon: 'notifications_active', title: 'Smart Alerts', desc: 'An automated email is sent every month with a list of LEIs due to expire within the month.' },
        { icon: 'fact_check', title: 'Audit Confidence', desc: 'Full status history and logs are built for compliance.' }
      ],
      'AMCs, PMS, AIFs': [
        { icon: 'verified', title: 'Stay Market-Ready', desc: 'Missed LEI renewals can restrict PMS, SIFs, AIFs and schemes from receiving or disbursing funds.' },
        { icon: 'visibility', title: 'Central Oversight', desc: 'Bring LEI across all PMS, SIFs, AIFs and schemes into one smart view.' },
        { icon: 'notifications_active', title: 'Smart Alerts', desc: 'An automated email is sent every month with a list of LEIs due to expire within the month.' },
        { icon: 'fact_check', title: 'Audit Confidence', desc: 'Full status history and logs are built for compliance.' }
      ]
    },
    oversight: {
      'Banks & NBFCs': [
        { title: 'Bulk Import', desc: 'Upload all your LEIs directly into the in-platform watchlist via excel.' },
        { title: 'Smart Watchlists', desc: 'Monitor LEIs by entity name, LEI codes, and LEI status.' },
        { title: 'Secure Uploads', desc: 'Files are virus-scanned before being accepted.' },
        { title: 'Role-Based Access', desc: 'Create teams, assign access, and manage actions.' },
        { title: 'Audit Logs', desc: 'A full activity trail showing who checked what and when.' },
        { title: 'Expiry Indicators', desc: 'Highlights indicate 60 days (yellow) and 30 days (red) alerts before LEI expiry for easy tracking.' },
        { title: 'Smart Search', desc: 'Quick search via LEI codes, company name, GSTIN, PAN, CIN, IEC code, NGO-Darpan ID, Udhyam ID, Pincode.' }
      ],
      'AMCs, PMS, AIFs': [
        { title: 'Bulk Import', desc: 'Upload all your scheme LEIs directly into the in-platform watchlist via excel.' },
        { title: 'Smart Watchlists', desc: 'Monitor LEIs by Scheme/Trust/AMC name, SIF/AIF/PMS name, LEI codes and LEI Status.' },
        { title: 'Secure Uploads', desc: 'Files are virus-scanned before being accepted.' },
        { title: 'Role-Based Access', desc: 'Create teams, assign access and manage actions.' },
        { title: 'Audit Logs', desc: 'A full activity trail showing who checked what and when.' },
        { title: 'Expiry Indicators', desc: 'Highlights indicate 60 days (yellow) and 30 days (red) alerts before LEI expiry for easy tracking.' },
        { title: 'Smart Search', desc: 'Quick search by Scheme/Trust/AMC name, SEBI\'s PMS/SIF/AIF Registration Number and LEI codes.' }
      ]
    }
  };

  document.addEventListener('DOMContentLoaded', function () {

    /* ========== SCROLL ANIMATIONS ========== */

    var observerOptions = {
      threshold: 0.1,
      rootMargin: '0px 0px -50px 0px'
    };

    var observer = new IntersectionObserver(function (entries) {
      entries.forEach(function (entry) {
        if (entry.isIntersecting) {
          entry.target.classList.add('visible');
        }
      });
    }, observerOptions);

    document.querySelectorAll('.scroll-animate').forEach(function (el) {
      observer.observe(el);
    });

    /* ========== AUDIENCE TABS ========== */

    function updateAudienceContent(audience) {
      var featuresGrid = document.querySelector('.features-grid');
      if (featuresGrid && audienceData.features[audience]) {
        featuresGrid.innerHTML = audienceData.features[audience].map(function (feature) {
          return '<div class="feature-card">' +
            '<div class="feature-icon">' +
            '<span class="material-icons-outlined">' + feature.icon + '</span>' +
            '</div>' +
            '<h3>' + feature.title + '</h3>' +
            '<p>' + feature.desc + '</p>' +
            '</div>';
        }).join('');
      }

      var whyList = document.querySelector('.why-list');
      if (whyList && audienceData.oversight[audience]) {
        whyList.innerHTML = audienceData.oversight[audience].map(function (item) {
          return '<li>' +
            '<span class="check-icon">' +
            '<span class="material-icons-outlined">check</span>' +
            '</span>' +
            '<div>' +
            '<strong>' + item.title + '</strong>' +
            '<span>' + item.desc + '</span>' +
            '</div>' +
            '</li>';
        }).join('');
      }
    }

    document.querySelectorAll('.audience-tab').forEach(function (tab) {
      tab.addEventListener('click', function () {
        document.querySelectorAll('.audience-tab').forEach(function (t) {
          t.classList.remove('active');
        });
        this.classList.add('active');
        updateAudienceContent(this.textContent.trim());
      });
    });

    /* ========== BROCHURE DROPDOWN ========== */

    var brochureBtn = document.querySelector('.brochure-dropdown-btn');
    if (brochureBtn) {
      brochureBtn.addEventListener('click', function (e) {
        e.stopPropagation();
        var wrapper = this.closest('.brochure-dropdown-wrapper');
        if (!wrapper) return;

        var menu = wrapper.querySelector('.brochure-dropdown-menu');

        if (!menu) {
          menu = document.createElement('div');
          menu.className = 'brochure-dropdown-menu show';
          menu.innerHTML =
            '<a href="/assets/resources/ManageLEI_for_Banks_NBFCs.pdf" target="_blank" class="dropdown-item">' +
            '<span class="material-icons-outlined">account_balance</span>' +
            'For Banks & NBFCs' +
            '</a>' +
            '<a href="/assets/resources/ManageLEI_for_AMCs_PMS_AIFs.pdf" target="_blank" class="dropdown-item">' +
            '<span class="material-icons-outlined">trending_up</span>' +
            'For AMCs, PMS, AIFs' +
            '</a>';
          wrapper.appendChild(menu);
        }
        else {
          menu.classList.toggle('show');
        }

        var chevron = this.querySelector('.chevron');
        if (chevron) {
          chevron.classList.toggle('open');
        }
      });

      document.addEventListener('click', function (e) {
        if (!e.target.closest('.brochure-dropdown-wrapper')) {
          document.querySelectorAll('.brochure-dropdown-menu').forEach(function (menu) {
            menu.classList.remove('show');
          });
          document.querySelectorAll('.chevron').forEach(function (chevron) {
            chevron.classList.remove('open');
          });
        }
      });
    }
  });
})();
