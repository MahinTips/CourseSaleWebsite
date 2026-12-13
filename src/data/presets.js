/**
 * 2 Complete Multi-Tenant Industry Presets:
 * 1. 'course'   -> অনলাইন কোর্স সেল (Zoom/Meet Live & Recorded Course Sales)
 * 2. 'coaching' -> কোচিং সেন্টার (Coaching Center & Live Admission Care)
 */

export const PRESET_META = {
  course: {
    key: 'course',
    labelBn: 'অনলাইন কোর্স সেল',
    labelEn: 'Online Course Sales',
    badge: '🎓 Online Course (Zoom / Meet)',
    accent: '#2563eb',
    description: 'Zoom ও Google Meet লাইভ কোর্স বিক্রি, প্রোমো ল্যান্ডিং পেজ ও অনলাইন এনরোলমেন্ট সিস্টেম।'
  },
  coaching: {
    key: 'coaching',
    labelBn: 'কোচিং সেন্টার',
    labelEn: 'Coaching Center',
    badge: '🚀 Coaching & Live Batches',
    accent: '#0f766e',
    description: 'অফলাইন ও Zoom/Meet লাইভ ব্যাচ, মডেল টেস্ট, টপার সাফল্য এবং অনলাইন ভর্তি ফর্ম।'
  }
};

export function getPresetTemplate(presetKey = 'course', overrides = {}) {
  const key = PRESET_META[presetKey] ? presetKey : 'course';

  if (key === 'coaching') {
    return buildCoachingPreset(overrides);
  }
  return buildCoursePreset(overrides);
}

function buildCoursePreset(o = {}) {
  const nameBn = o.brandNameBn || 'ব্রাইট স্কিল একাডেমি';
  const nameEn = o.brandNameEn || 'Bright Skill Academy';
  const phone = o.phone || '01700-000000';
  const email = o.email || 'hello@brightskill.com';
  const address = o.address || 'বাড়ি ১২, রোড ৫, ধানমন্ডি, ঢাকা-১২০৫';

  return {
    site: {
      preset: 'course',
      theme: {
        primaryColor: '#2563eb',
        secondaryColor: '#0ea5e9',
        accentColor: '#f59e0b',
        darkBg: '#0f172a',
        fontFamily: 'Hind Siliguri'
      },
      header: {
        brandNameBn: nameBn,
        brandNameEn: nameEn,
        tagline: 'ক্যারিয়ার ও স্কিল ডেভেলপমেন্টের নির্ভরযোগ্য অনলাইন প্লাটফর্ম',
        logoUrl: '',
        faviconUrl: '',
        topPhone: phone,
        topEmail: email,
        announcementBar: '🔥 স্পেশাল অফার! সকল লাইভ ও রেকর্ডেড কোর্সে ৫০% ছাড় চলছে — সীমিত সময়ের জন্য!',
        ctaText: 'কোর্সে ভর্তি হোন',
        ctaLink: '#enroll-form',
        navItems: [
          { id: 'n1', label: 'হোম', url: '#home' },
          { id: 'n2', label: 'কোর্সসমূহ', url: '#offerings' },
          { id: 'n3', label: 'মেনটরবৃন্দ', url: '#mentors' },
          { id: 'n4', label: 'রিভিউ', url: '#testimonials' },
          { id: 'n5', label: 'অনলাইন ফর্ম', url: '#enroll-form' },
          { id: 'n6', label: 'আমাদের সম্পর্কে', url: '/p/about-us' }
        ]
      },
      hero: {
        badge: '🏆 বাংলাদেশের ১ নম্বর প্র্যাকটিক্যাল স্কিল একাডেমি',
        title: 'নিজেকে গড়ে তুলুন',
        highlight: 'আগামীর দক্ষতায়',
        subtitle:
          'ফ্রিল্যান্সিং, ওয়েব ডেভেলপমেন্ট, ডিজিটাল মার্কেটিং ও গ্রাফিক ডিজাইন শিখে ঘরে বসেই গড়ে তুলুন সফল ক্যারিয়ার। লাইভ সাপোর্ট ও সার্টিফিকেটসহ কমপ্লিট গাইডলাইন।',
        primaryBtnText: 'কোর্স সমূহ দেখুন ↗',
        primaryBtnLink: '#offerings',
        secondaryBtnText: 'ফ্রি সেমিনারে রেজিস্ট্রেশন',
        secondaryBtnLink: '#enroll-form',
        imageUrl: 'https://images.unsplash.com/photo-1522202176988-66273c2fd55f?auto=format&fit=crop&w=1400&q=80',
        videoUrl: '',
        autoPlayMs: 5500,
        showStats: true,
        slides: [
          {
            id: 'sl1',
            badge: '🏆 বাংলাদেশের ১ নম্বর প্র্যাকটিক্যাল স্কিল একাডেমি',
            title: 'নিজেকে গড়ে তুলুন',
            highlight: 'আগামীর দক্ষতায়',
            subtitle: 'ফ্রিল্যান্সিং, ওয়েব ডেভেলপমেন্ট, ডিজিটাল মার্কেটিং ও গ্রাফিক ডিজাইন শিখে ঘরে বসেই গড়ে তুলুন সফল ক্যারিয়ার।',
            imageUrl: 'https://images.unsplash.com/photo-1522202176988-66273c2fd55f?auto=format&fit=crop&w=1400&q=80',
            videoUrl: '',
            primaryBtnText: 'কোর্স সমূহ দেখুন ↗',
            primaryBtnLink: '#offerings',
            secondaryBtnText: 'ফ্রি সেমিনারে রেজিস্ট্রেশন',
            secondaryBtnLink: '#enroll-form'
          },
          {
            id: 'sl2',
            badge: '🚀 লাইভ প্রজেক্ট ও ১-টু-১ মেনটর সাপোর্ট',
            title: 'শূন্য থেকে প্রো লেভেল',
            highlight: 'রিয়েল-লাইফ প্রজেক্টে',
            subtitle: 'প্রতি সপ্তাহে লাইভ কোড রিভিউ, অ্যাসাইনমেন্ট এবং কোর্স শেষে জব প্লেসমেন্ট ও মার্কেটপ্লেস গাইডলাইন।',
            imageUrl: 'https://images.unsplash.com/photo-1531482615713-2afd69097998?auto=format&fit=crop&w=1400&q=80',
            videoUrl: '',
            primaryBtnText: 'এখনই এনরোল করুন ↗',
            primaryBtnLink: '#enroll-form',
            secondaryBtnText: 'আমাদের সম্পর্কে',
            secondaryBtnLink: '/p/about-us'
          }
        ],
        stats: [
          { label: 'সফল শিক্ষার্থী', value: '১৫,০০০+' },
          { label: 'প্রিমিয়াম কোর্স', value: '৩৫+' },
          { label: 'অভিজ্ঞ মেনটর', value: '২৫+' },
          { label: 'কোর্স রেটিং', value: '৪.৯ ★' }
        ]
      },
      sectionsOrder: ['hero', 'features', 'offerings', 'about', 'mentors', 'testimonials', 'faq', 'form', 'cta'],
      visibility: {
        announcement: true,
        hero: true,
        features: true,
        offerings: true,
        about: true,
        mentors: true,
        testimonials: true,
        faq: true,
        form: true,
        cta: true
      },
      featuresSection: {
        heading: 'কেন আমাদের কোর্স সবার থেকে আলাদা?',
        subheading: 'শুধুমাত্র ভিডিও নয়, আমরা নিশ্চিত করি প্রজেক্ট-বেসড লার্নিং এবং ২৪/৭ মেনটর সাপোর্ট।',
        items: [
          { icon: '🎥', title: 'লাইভ ও রেকর্ডেড ক্লাস', desc: 'যেকোনো সময় মোবাইল বা কম্পিউটার থেকে লাইফটাইম অ্যাক্সেস।' },
          { icon: '💼', title: 'রিয়েল-লাইফ প্রজেক্ট', desc: 'কোর্স চলাকালীন ১০+ রিয়েল প্রজেক্ট করে পোর্টফোলিও তৈরি।' },
          { icon: '🤝', title: '১-টু-১ মেনটর সাপোর্ট', desc: 'প্রতিদিন নির্ধারিত সাপোর্ট সেশনে সরাসরি সমস্যার সমাধান।' },
          { icon: '📜', title: 'ভেরিফায়েড সার্টিফিকেট', desc: 'কোর্স শেষে পাবেন জব ও ফ্রিল্যান্সিং মার্কেটে গ্রহণযোগ্য সার্টিফিকেট।' }
        ]
      },
      offeringsSection: {
        heading: 'জনপ্রিয় অনলাইন কোর্সসমূহ',
        subheading: 'আপনার পছন্দের স্কিল বেছে নিন এবং আজই যাত্রা শুরু করুন।',
        items: [
          {
            id: 'c1',
            badge: 'Zoom Live ব্যাচ',
            deliveryMode: 'Zoom Live + Recorded',
            liveSchedule: 'শনি, সোম, বুধ • রাত ৮:৩০ টা',
            meetingLink: 'https://zoom.us/j/1234567890',
            meetingPasscode: 'Pass: 2026',
            communityLink: 'https://chat.whatsapp.com/',
            title: 'ফুল-স্ট্যাক ওয়েব ডেভেলপমেন্ট (React + Firebase)',
            category: 'Web Development',
            duration: '৪ মাস (৪৮টি লাইভ ক্লাস)',
            price: '৳৩,৫০০',
            oldPrice: '৳৭,০০০',
            instructor: 'তানভীর আহমেদ',
            rating: '4.9',
            image: 'https://images.unsplash.com/photo-1498050108023-c5249f4df085?auto=format&fit=crop&w=900&q=80',
            highlights: ['Zoom-এ লাইভ প্র্যাকটিক্যাল ক্লাস', 'ক্লাস শেষে রেকর্ডেড ভিডিও', '৫টি লাইভ প্রজেক্ট']
          },
          {
            id: 'c2',
            badge: 'Google Meet Live',
            deliveryMode: 'Google Meet Live',
            liveSchedule: 'রবি, মঙ্গল, বৃহস্পতি • রাত ৯:০০ টা',
            meetingLink: 'https://meet.google.com/abc-defg-hij',
            meetingPasscode: 'Direct Meet Link',
            communityLink: 'https://chat.whatsapp.com/',
            title: 'ডিজিটাল মার্কেটিং ও এফ-কমার্স মাস্টারক্লাস',
            category: 'Digital Marketing',
            duration: '৩ মাস (৩৬টি লাইভ ক্লাস)',
            price: '৳২,৫০০',
            oldPrice: '৳৫,০০০',
            instructor: 'সাদিয়া ইসলাম',
            rating: '4.8',
            image: 'https://images.unsplash.com/photo-1460925895917-afdab827c52f?auto=format&fit=crop&w=900&q=80',
            highlights: ['Google Meet লাইভ সেশন', 'Facebook Ads ও SEO লাইভ প্রজেক্ট', 'ফ্রিল্যান্সিং মার্কেটপ্লেস গাইড']
          },
          {
            id: 'c3',
            badge: 'Zoom + Support',
            deliveryMode: 'Zoom Live Class',
            liveSchedule: 'শুক্র ও শনি • সন্ধ্যা ৭:৩০ টা',
            meetingLink: 'https://zoom.us/j/9876543210',
            meetingPasscode: 'Pass: design26',
            communityLink: 'https://chat.whatsapp.com/',
            title: 'গ্রাফিক ডিজাইন ও ব্র্যান্ড আইডেন্টিটি',
            category: 'Creative Design',
            duration: '৩ মাস (৩২টি ক্লাস)',
            price: '৳২,২০০',
            oldPrice: '৳৪,৫০০',
            instructor: 'মাহমুদুল হাসান',
            rating: '4.9',
            image: 'https://images.unsplash.com/photo-1626785774573-4b799315345d?auto=format&fit=crop&w=900&q=80',
            highlights: ['Photoshop & Illustrator লাইভ', 'Logo & Social Media Kit', 'Behance Portfolio']
          }
        ]
      },
      aboutSection: {
        badge: 'আমাদের গল্প',
        title: 'দক্ষ জনশক্তি গড়ে তোলাই আমাদের প্রধান লক্ষ্য',
        description:
          'গত ৫ বছরে আমরা ১৫ হাজারের বেশি শিক্ষার্থীকে আধুনিক প্রযুক্তিনির্ভর দক্ষতায় প্রশিক্ষিত করেছি। আমাদের প্রতিটি কোর্স ইন্ডাস্ট্রি এক্সপার্টদের দিয়ে কারিকুলাম অনুযায়ী সাজানো যাতে নতুনরাও সহজে শিখতে পারেন।',
        imageUrl: 'https://images.unsplash.com/photo-1531482615713-2afd69097998?auto=format&fit=crop&w=1000&q=80',
        bullets: [
          'শূন্য থেকে শুরু করে অ্যাডভান্স লেভেল পর্যন্ত সহজ বাংলা টিউটোরিয়াল',
          'প্রতি সপ্তাহে অ্যাসাইনমেন্ট ও কোড/ডিজাইন রিভিউ',
          'সফল শিক্ষার্থীদের জন্য ইন্টার্নশিপ ও জব প্লেসমেন্ট সহায়তা'
        ]
      },
      mentorsSection: {
        heading: 'আমাদের অভিজ্ঞ মেনটরবৃন্দ',
        subheading: 'দেশের শীর্ষস্থানীয় টেক কোম্পানি ও ফ্রিল্যান্সিং মার্কেটপ্লেসে সফল এক্সপার্টরা।',
        items: [
          {
            name: 'তানভীর আহমেদ',
            role: 'Lead Full-Stack Instructor',
            exp: '৮+ বছরের অভিজ্ঞতা',
            avatar: 'https://images.unsplash.com/photo-1560250097-0b93528c311a?auto=format&fit=crop&w=500&q=80'
          },
          {
            name: 'সাদিয়া ইসলাম',
            role: 'Senior Growth & SEO Strategist',
            exp: '৬+ বছরের অভিজ্ঞতা',
            avatar: 'https://images.unsplash.com/photo-1573496359142-b8d87734a5a2?auto=format&fit=crop&w=500&q=80'
          },
          {
            name: 'মাহমুদুল হাসান',
            role: 'Creative Brand Director',
            exp: '৭+ বছরের অভিজ্ঞতা',
            avatar: 'https://images.unsplash.com/photo-1472099645785-5658abf4ff4e?auto=format&fit=crop&w=500&q=80'
          }
        ]
      },
      testimonialsSection: {
        heading: 'শিক্ষার্থীদের সফলতার গল্প',
        subheading: 'আমাদের কোর্স সম্পন্ন করে শিক্ষার্থীরা যা বলছেন।',
        items: [
          {
            name: 'রাকিবুল ইসলাম',
            tag: 'Web Development Batch 12',
            quote: 'একদম শুরু থেকে প্রতিটি টপিক এত সহজভাবে বোঝানো হয়েছে যে কোর্স শেষ হওয়ার আগেই আমি প্রথম ক্লায়েন্টের কাজ পেয়েছি!'
          },
          {
            name: 'নুসরাত জাহান',
            tag: 'Digital Marketing Batch 09',
            quote: 'সাপোর্ট টিম সত্যিই অসাধারণ। যেকোনো সমস্যায় মেসেজ দিলেই দ্রুত সমাধান পাওয়া যায়।'
          },
          {
            name: 'আরিফুল হক',
            tag: 'Graphic Design Batch 15',
            quote: 'কোর্সের প্রজেক্টগুলো আমাকে একটি শক্তিশালী পোর্টফোলিও বানাতে সাহায্য করেছে।'
          }
        ]
      },
      faqSection: {
        heading: 'সাধারণ জিজ্ঞাসা (FAQ)',
        items: [
          {
            q: 'কোর্সে ভর্তি হওয়ার পর ভিডিও কতদিন দেখা যাবে?',
            a: 'একবার ভর্তি হলে আপনি সকল রেকর্ডেড ক্লাস ও রিসোর্স আজীবন (Lifetime Access) দেখতে পারবেন।'
          },
          {
            q: 'মোবাইল দিয়ে কি কোর্স করা সম্ভব?',
            a: 'জ্বি, আমাদের ওয়েবসাইট সম্পূর্ণ মোবাইল ফ্রেন্ডলি। তবে প্র্যাকটিসের জন্য ল্যাপটপ বা কম্পিউটার থাকলে ভালো হয়।'
          },
          {
            q: 'পেমেন্ট কীভাবে সম্পন্ন করবো?',
            a: 'অনলাইন ফর্ম পূরণ করে বিকাশ, নগদ অথবা রকেটের মাধ্যমে খুব সহজেই কোর্স ফি পরিশোধ করতে পারবেন।'
          }
        ]
      },
      formSection: {
        heading: 'অনলাইন কোর্স এনরোলমেন্ট ফর্ম',
        subheading: 'নিচের ফর্মটি পূরণ করে আপনার সিট কনফার্ম করুন। আমাদের টিম দ্রুত যোগাযোগ করবে।',
        activeFormId: 'default-enrollment-form',
        paymentNote: 'বিকাশ / নগদ মার্চেন্ট: 01700-000000 (পেমেন্ট করে ট্রানজেকশন আইডি লিখুন অথবা ফ্রি ডেমো সিলেক্ট করুন)'
      },
      ctaSection: {
        title: 'আজই আপনার দক্ষতা অর্জনের যাত্রা শুরু করুন!',
        subtitle: 'যেকোনো পরামর্শ বা কোর্স সংক্রান্ত তথ্যের জন্য আমাদের হেল্পলাইনে কল করুন।',
        btnText: 'এখনই ফর্ম পূরণ করুন',
        btnLink: '#enroll-form'
      },
      footer: {
        columnCount: 3,
        aboutText: `${nameBn} — যুগোপযোগী ও প্র্যাকটিক্যাল অনলাইন শিক্ষার আধুনিক প্লাটফর্ম।`,
        address,
        phone,
        email,
        copyright: `© ${new Date().getFullYear()} ${nameBn}। সর্বস্বত্ব সংরক্ষিত।`,
        bottomRightText: 'Powered by WebCMS Multi-Tenant',
        social: {
          facebook: 'https://facebook.com',
          youtube: 'https://youtube.com',
          whatsapp: `https://wa.me/88${phone.replace(/[^0-9]/g, '')}`
        },
        quickLinks: [
          { label: 'আমাদের সম্পর্কে', url: '/p/about-us' },
          { label: 'সকল কোর্স', url: '/p/all-courses' },
          { label: 'রিফান্ড পলিসি', url: '/p/privacy-policy' }
        ],
        columns: [
          {
            id: 'col-about',
            title: nameBn,
            type: 'about',
            content: `${nameBn} — যুগোপযোগী ও প্র্যাকটিক্যাল অনলাইন শিক্ষার আধুনিক প্লাটফর্ম।`
          },
          {
            id: 'col-links',
            title: 'প্রয়োজনীয় লিংক',
            type: 'links',
            links: [
              { label: 'আমাদের সম্পর্কে', url: '/p/about-us' },
              { label: 'সকল কোর্স', url: '/p/all-courses' },
              { label: 'রিফান্ড পলিসি', url: '/p/privacy-policy' }
            ]
          },
          {
            id: 'col-contact',
            title: 'যোগাযোগ',
            type: 'contact',
            content: ''
          }
        ]
      },
      seo: {
        browserTitle: `${nameBn} | অনলাইন কোর্স ও ক্যারিয়ার গাইডলাইন`,
        metaDescription: `${nameBn} থেকে শিখুন ওয়েব ডেভেলপমেন্ট, ডিজিটাল মার্কেটিং ও গ্রাফিক ডিজাইন। লাইভ সাপোর্ট ও সার্টিফিকেটসহ অনলাইনে ভর্তি হোন।`,
        metaKeywords: `${nameBn}, ${nameEn}, অনলাইন কোর্স, ফ্রিল্যান্সিং কোর্স, ওয়েব ডেভেলপমেন্ট`,
        faviconUrl: '',
        ogImage: '',
        robots: 'index, follow',
        googleAnalyticsId: '',
        googleSiteVerification: ''
      }
    },
    pages: [
      {
        id: 'about-us',
        title: 'আমাদের সম্পর্কে',
        slug: 'about-us',
        status: 'published',
        template: 'standard',
        featuredImage: 'https://images.unsplash.com/photo-1522071820081-009f0129c71c?auto=format&fit=crop&w=1200&q=80',
        content: `<h2>${nameBn}-তে আপনাকে স্বাগতম</h2><p>আমরা বিশ্বাস করি সঠিক দিকনির্দেশনা এবং প্র্যাকটিক্যাল প্রজেক্টের মাধ্যমে যে কেউ দক্ষ হয়ে উঠতে পারেন। আমাদের প্ল্যাটফর্মে প্রতিটি কোর্স ইন্ডাস্ট্রি স্ট্যান্ডার্ড অনুযায়ী তৈরি।</p><h3>আমাদের মিশন</h3><ul><li>সাশ্রয়ী মূল্যে মানসম্মত প্রযুক্তি শিক্ষা পৌঁছে দেওয়া</li><li>প্র্যাকটিক্যাল প্রজেক্ট ও লাইভ মেনটরিং নিশ্চিত করা</li><li>ফ্রিল্যান্সিং ও জব মার্কেটের জন্য যোগ্য করে তোলা</li></ul>`,
        embeddedFormId: '',
        seo: {
          browserTitle: `আমাদের সম্পর্কে | ${nameBn}`,
          metaDescription: `${nameBn} এর লক্ষ্য, উদ্দেশ্য ও অভিজ্ঞ মেনটর টিম সম্পর্কে বিস্তারিত জানুন।`,
          metaKeywords: `${nameBn}, আমাদের সম্পর্কে, অনলাইন একাডেমি`,
          faviconUrl: '',
          robots: 'index, follow',
          schemaType: 'AboutPage'
        }
      },
      {
        id: 'all-courses',
        title: 'সকল কোর্সের তালিকা ও সিলেবাস',
        slug: 'all-courses',
        status: 'published',
        template: 'standard',
        featuredImage: '',
        content: `<h2>আমাদের চলমান প্রিমিয়াম কোর্সসমূহ</h2><p>নিচের যেকোনো কোর্সে ভর্তি হতে সরাসরি নিচের অনলাইন এনরোলমেন্ট ফর্মটি পূরণ করুন।</p><ul><li><strong>ফুল-স্ট্যাক ওয়েব ডেভেলপমেন্ট:</strong> ৪ মাস — ৳৩,৫০০</li><li><strong>ডিজিটাল মার্কেটিং ও SEO:</strong> ৩ মাস — ৳২,৫০০</li><li><strong>গ্রাফিক ডিজাইন প্রো:</strong> ৩ মাস — ৳২,২০০</li></ul>`,
        embeddedFormId: 'default-enrollment-form',
        seo: {
          browserTitle: `সকল কোর্স | ${nameBn}`,
          metaDescription: `${nameBn} এর সকল অনলাইন কোর্স, ফি ও সিলেবাস দেখুন এবং অনলাইনে ভর্তি হোন।`,
          metaKeywords: 'অনলাইন কোর্স তালিকা, কোর্স ফি, ভর্তি ফর্ম',
          faviconUrl: '',
          robots: 'index, follow',
          schemaType: 'Course'
        }
      },
      {
        id: 'privacy-policy',
        title: 'টার্মস ও রিফান্ড পলিসি',
        slug: 'privacy-policy',
        status: 'published',
        template: 'standard',
        featuredImage: '',
        content: `<h2>নীতিমালা ও রিফান্ড শর্তাবলি</h2><p>ভর্তি হওয়ার ৭ দিনের মধ্যে কোনো যৌক্তিক কারণে কোর্স পরিবর্তন বা রিফান্ডের আবেদন করার সুযোগ রয়েছে। বিস্তারিত জানতে আমাদের হেল্পলাইনে যোগাযোগ করুন।</p>`,
        embeddedFormId: '',
        seo: {
          browserTitle: `টার্মস ও পলিসি | ${nameBn}`,
          metaDescription: `${nameBn} এর শর্তাবলি ও রিফান্ড পলিসি।`,
          metaKeywords: 'রিফান্ড পলিসি, শর্তাবলি',
          faviconUrl: '',
          robots: 'index, follow',
          schemaType: 'WebPage'
        }
      }
    ],
    forms: [
      {
        id: 'default-enrollment-form',
        title: 'অনলাইন কোর্স ভর্তি / ডেমো রেজিস্ট্রেশন ফর্ম',
        submitBtnText: 'আবেদন সাবমিট করুন',
        successMessage: 'ধন্যবাদ! আপনার কোর্স আবেদন সফলভাবে জমা হয়েছে। কিছুক্ষণের মধ্যে আমাদের প্রতিনিধি কল করবেন।',
        fields: [
          { id: 'fullName', label: 'শিক্ষার্থীর পূর্ণ নাম', type: 'text', required: true, placeholder: 'যেমন: মো. মাহিন রহমান' },
          { id: 'phone', label: 'মোবাইল নম্বর (WhatsApp)', type: 'tel', required: true, placeholder: '017XXXXXXXX' },
          { id: 'email', label: 'ইমেইল অ্যাড্রেস', type: 'email', required: false, placeholder: 'you@example.com' },
          {
            id: 'courseName',
            label: 'পছন্দের কোর্স নির্বাচন করুন',
            type: 'select',
            required: true,
            options: [
              'ফুল-স্ট্যাক ওয়েব ডেভেলপমেন্ট (৳৩,৫০০)',
              'ডিজিটাল মার্কেটিং মাস্টারক্লাস (৳২,৫০০)',
              'গ্রাফিক ডিজাইন ও ব্র্যান্ডিং (৳২,২০০)',
              'ফ্রি ক্যারিয়ার গাইডলাইন সেমিনার (ফ্রি)'
            ]
          },
          {
            id: 'paymentMethod',
            label: 'পেমেন্ট মাধ্যম',
            type: 'select',
            required: true,
            options: ['bKash', 'Nagad', 'Rocket', 'ব্যাংক ট্রান্সফার', 'ফ্রি ডেমো ক্লাস']
          },
          { id: 'trxId', label: 'ট্রানজেকশন আইডি (যদি পেমেন্ট করে থাকেন)', type: 'text', required: false, placeholder: 'যেমন: 9A8B7C6D5E' },
          { id: 'notes', label: 'আপনার কোনো প্রশ্ন বা মন্তব্য', type: 'textarea', required: false, placeholder: 'বিস্তারিত লিখুন...' }
        ]
      }
    ]
  };
}

function buildCoachingPreset(o = {}) {
  const nameBn = o.brandNameBn || 'সফলতা একাডেমিক ও এডমিশন কোচিং';
  const nameEn = o.brandNameEn || 'Safalta Coaching Center';
  const phone = o.phone || '01800-000000';
  const email = o.email || 'admission@safaltacoaching.com';
  const address = o.address || 'কলেজ রোড, ফার্মগেট, ঢাকা-১২১৫';

  return {
    site: {
      preset: 'coaching',
      theme: {
        primaryColor: '#0f766e',
        secondaryColor: '#0284c7',
        accentColor: '#d97706',
        darkBg: '#0b192c',
        fontFamily: 'Hind Siliguri'
      },
      header: {
        brandNameBn: nameBn,
        brandNameEn: nameEn,
        tagline: 'HSC একাডেমিক, মেডিকেল, ইঞ্জিনিয়ারিং ও বিশ্ববিদ্যালয় ভর্তি প্রস্তুতির সেরা ঠিকানা',
        logoUrl: '',
        faviconUrl: '',
        topPhone: phone,
        topEmail: email,
        announcementBar: '📢 ২০২৬-২৭ শিক্ষাবর্ষের HSC ও এডমিশন ব্যাচে ভর্তি চলছে! প্রথম ৫০ জন পাচ্ছেন ২০% স্কলারশিপ!',
        ctaText: 'ব্যাচে ভর্তি ফর্ম',
        ctaLink: '#enroll-form',
        navItems: [
          { id: 'n1', label: 'হোম', url: '#home' },
          { id: 'n2', label: 'চলমান ব্যাচ', url: '#offerings' },
          { id: 'n3', label: 'শিক্ষক প্যানেল', url: '#mentors' },
          { id: 'n4', label: 'সাফল্য', url: '#testimonials' },
          { id: 'n5', label: 'অনলাইন ভর্তি', url: '#enroll-form' },
          { id: 'n6', label: 'রুটিন ও তথ্য', url: '/p/batch-routine' }
        ]
      },
      hero: {
        badge: '🎯 বিগত ১০ বছরে ৫,২০০+ পাবলিক বিশ্ববিদ্যালয় ও মেডিকেলে চান্সপ্রাপ্ত',
        title: 'স্বপ্ন জয়ের পথে',
        highlight: 'সঠিক দিকনির্দেশনা',
        subtitle:
          'অভিজ্ঞ শিক্ষক মণ্ডলী, সাপ্তাহিক OMR মডেল টেস্ট, প্রিন্টেড লেকচার শিট ও নিবিড় তত্ত্বাবধানে প্রতিটি শিক্ষার্থীকে গড়ে তোলা হয় বোর্ড ও ভর্তি পরীক্ষার জন্য শতভাগ প্রস্তুত।',
        primaryBtnText: 'অনলাইনে ভর্তি ফর্ম পূরণ ↗',
        primaryBtnLink: '#enroll-form',
        secondaryBtnText: 'ব্যাচ সমূহ দেখুন',
        secondaryBtnLink: '#offerings',
        imageUrl: 'https://images.unsplash.com/photo-1524178232363-1fb2b075b655?auto=format&fit=crop&w=1400&q=80',
        videoUrl: '',
        autoPlayMs: 5500,
        showStats: true,
        slides: [
          {
            id: 'sl1',
            badge: '🎯 বিগত ১০ বছরে ৫,২০০+ পাবলিক বিশ্ববিদ্যালয় ও মেডিকেলে চান্সপ্রাপ্ত',
            title: 'স্বপ্ন জয়ের পথে',
            highlight: 'সঠিক দিকনির্দেশনা',
            subtitle: 'অভিজ্ঞ শিক্ষক মণ্ডলী, সাপ্তাহিক OMR মডেল টেস্ট ও প্রিন্টেড লেকচার শিটে বোর্ড ও ভর্তি পরীক্ষার পূর্ণাঙ্গ প্রস্তুতি।',
            imageUrl: 'https://images.unsplash.com/photo-1524178232363-1fb2b075b655?auto=format&fit=crop&w=1400&q=80',
            videoUrl: '',
            primaryBtnText: 'অনলাইনে ভর্তি ফর্ম পূরণ ↗',
            primaryBtnLink: '#enroll-form',
            secondaryBtnText: 'ব্যাচ সমূহ দেখুন',
            secondaryBtnLink: '#offerings'
          },
          {
            id: 'sl2',
            badge: '🔥 স্কলারশিপ ও ফ্রি মডেল টেস্ট রেজিস্ট্রেশন',
            title: 'সাপ্তাহিক OMR পরীক্ষা',
            highlight: 'মেধাবৃত্তি ও ডাউট সলভিং',
            subtitle: 'প্রতিটি শিক্ষার্থীর দুর্বলতা চিহ্নিত করে আলাদা কেয়ার এবং অভিভাবকের মোবাইলে তাৎক্ষণিক রেজাল্ট SMS।',
            imageUrl: 'https://images.unsplash.com/photo-1523240795612-9a054b0db644?auto=format&fit=crop&w=1400&q=80',
            videoUrl: '',
            primaryBtnText: 'স্কলারশিপ তথ্য ↗',
            primaryBtnLink: '/p/scholarship-info',
            secondaryBtnText: 'রুটিন দেখুন',
            secondaryBtnLink: '/p/batch-routine'
          }
        ],
        stats: [
          { label: 'চান্সপ্রাপ্ত শিক্ষার্থী', value: '৫,২০০+' },
          { label: 'বোর্ড এ+ প্রাপ্ত', value: '৯৬%' },
          { label: 'অভিজ্ঞ টিচার্স প্যানেল', value: '৪০+' },
          { label: 'মডেল টেস্ট / বছর', value: '১২০+' }
        ]
      },
      sectionsOrder: ['hero', 'features', 'offerings', 'about', 'mentors', 'testimonials', 'faq', 'form', 'cta'],
      visibility: {
        announcement: true,
        hero: true,
        features: true,
        offerings: true,
        about: true,
        mentors: true,
        testimonials: true,
        faq: true,
        form: true,
        cta: true
      },
      featuresSection: {
        heading: 'আমাদের কোচিংয়ের বিশেষ সুবিধাসমূহ',
        subheading: 'শুধু পড়ানো নয়, প্রতিটি শিক্ষার্থীর দুর্বলতা চিহ্নিত করে আলাদা কেয়ার নেওয়া হয়।',
        items: [
          { icon: '📝', title: 'ডেইলি ও উইকলি এক্সাম', desc: 'প্রতিটি ক্লাসের পর কুইজ এবং প্রতি সপ্তাহে OMR পদ্ধতিতে মডেল টেস্ট।' },
          { icon: '📚', title: 'সমৃদ্ধ লেকচার শিট', desc: 'গাইড ও মূল বইয়ের সমন্বয়ে তৈরি নিজস্ব রঙিন ও আপডেটেড শিট।' },
          { icon: '📱', title: 'অভিভাবক SMS অ্যালার্ট', desc: 'উপস্থিতি ও পরীক্ষার নম্বর তাৎক্ষণিক অভিভাবকের মোবাইলে এসএমএস।' },
          { icon: '💡', title: 'ডাউট সলভিং কেয়ার', desc: 'ক্লাসের বাইরেও সার্বক্ষণিক শিক্ষক দ্বারা বিষয়ভিত্তিক সমস্যা সমাধান।' }
        ]
      },
      offeringsSection: {
        heading: 'ভর্তি চলছে — চলমান ব্যাচসমূহ',
        subheading: 'অফলাইন ও অনলাইন হাইব্রিড ব্যাচ থেকে আপনার উপযুক্ত ব্যাচ বেছে নিন।',
        items: [
          {
            id: 'b1',
            badge: 'ভর্তি চলছে (Hybrid + Zoom)',
            deliveryMode: 'Offline + Zoom Live',
            liveSchedule: 'সকাল ৮:০০ / বিকাল ৪:০০ টা',
            meetingLink: 'https://zoom.us/j/555444333',
            meetingPasscode: 'Pass: hsc26',
            communityLink: '',
            title: 'HSC বিজ্ঞান একাডেমিক কমপ্লিট ব্যাচ (১ম ও ২য় বর্ষ)',
            category: 'HSC Academic',
            duration: 'সপ্তাহে ৫ দিন (সকাল / বিকাল)',
            price: '৳২,৫০০/মাস',
            oldPrice: '৳৩,২০০',
            instructor: 'বুয়েট ও ঢাবি প্যানেল',
            rating: '4.9',
            image: 'https://images.unsplash.com/photo-1434030216411-0b793f4b4173?auto=format&fit=crop&w=900&q=80',
            highlights: ['পদার্থ, রসায়ন, উচ্চতর গণিত ও জীববিজ্ঞান', 'Zoom-এ লাইভ ব্যাকআপ ক্লাস', 'মাসিক মেধাবৃত্তি']
          },
          {
            id: 'b2',
            badge: 'স্পেশাল ব্যাচ (Google Meet)',
            deliveryMode: 'Google Meet Live + Offline',
            liveSchedule: 'শনি, সোম, বুধ • বিকাল ৩:৩০ টা',
            meetingLink: 'https://meet.google.com/med-care-26',
            meetingPasscode: '',
            communityLink: '',
            title: 'মেডিকেল ও ভার্সিটি এডমিশন স্পেশাল কেয়ার',
            category: 'Admission Care',
            duration: '৪ মাস (ক্র্যাশ ও মডেল টেস্ট)',
            price: '৳১২,০০০ (এককালীন)',
            oldPrice: '৳১৬,০০০',
            instructor: 'ঢামেক ও ঢাবি শিক্ষকবৃন্দ',
            rating: '5.0',
            image: 'https://images.unsplash.com/photo-1576091160399-112ba8d25d1d?auto=format&fit=crop&w=900&q=80',
            highlights: ['মূল বই লাইন-বাই-লাইন অ্যানালাইসিস', '৩০টি ফাইনাল OMR মডেল টেস্ট', 'সাপ্তাহিক মেন্টর গাইডলাইন']
          },
          {
            id: 'b3',
            badge: 'এসএসসি ব্যাচ',
            deliveryMode: 'Offline + Zoom Live',
            liveSchedule: 'রবি, মঙ্গল, বৃহস্পতি • বিকাল ৪:০০ টা',
            meetingLink: 'https://zoom.us/j/111222333',
            meetingPasscode: 'Pass: ssc26',
            communityLink: '',
            title: 'SSC (৯ম-১০ম শ্রেণি) সুপার কেয়ার ব্যাচ',
            category: 'SSC Academic',
            duration: 'সপ্তাহে ৪ দিন',
            price: '৳১,৮০০/মাস',
            oldPrice: '৳২,৪০০',
            instructor: 'অভিজ্ঞ বোর্ড পরীক্ষকবৃন্দ',
            rating: '4.9',
            image: 'https://images.unsplash.com/photo-1503676260728-1c00da094a0b?auto=format&fit=crop&w=900&q=80',
            highlights: ['গণিত, ইংরেজি ও বিজ্ঞান বিশেষ ক্লাস', 'বোর্ড প্রশ্ন সলভ ক্লাস', 'অভিভাবক সমাবেশ']
          }
        ]
      },
      aboutSection: {
        badge: 'আমাদের পরিচিতি',
        title: 'শিক্ষার্থীর মেধা বিকাশে এক যুগের বিশ্বস্ত প্রতিষ্ঠান',
        description: `${nameBn} প্রতিষ্ঠালগ্ন থেকেই মানসম্মত পাঠদান এবং নিয়মিত মূল্যায়নের মাধ্যমে শিক্ষার্থীদের বোর্ড ও ভর্তি পরীক্ষায় শীর্ষস্থান অর্জনে সহায়তা করে আসছে।`,
        imageUrl: 'https://images.unsplash.com/photo-1523240795612-9a054b0db644?auto=format&fit=crop&w=1000&q=80',
        bullets: [
          'ছোট ব্যাচ সাইজ যাতে প্রতিটি শিক্ষার্থী শিক্ষকের সরাসরি নজরদারিতে থাকে',
          'মেধাবী ও অসচ্ছল শিক্ষার্থীদের জন্য বিশেষ বৃত্তির ব্যবস্থা',
          'স্মার্ট মাল্টিমিডিয়া ও শীতাতপ নিয়ন্ত্রিত ক্লাসরুম'
        ]
      },
      mentorsSection: {
        heading: 'আমাদের স্বনামধন্য শিক্ষক প্যানেল',
        subheading: 'দেশের সেরা বিশ্ববিদ্যালয় ও মেডিকেল কলেজ থেকে আসা মেধাবী শিক্ষকবৃন্দ।',
        items: [
          {
            name: 'ইঞ্জি. রাশেদুল করিম',
            role: 'পদার্থবিজ্ঞান ও গণিত (BUET)',
            exp: '১০ বছরের শিক্ষকতা',
            avatar: 'https://images.unsplash.com/photo-1560250097-0b93528c311a?auto=format&fit=crop&w=500&q=80'
          },
          {
            name: 'ডা. ফারহানা তাসনিম',
            role: 'জীববিজ্ঞান (DMC)',
            exp: '৭ বছরের অভিজ্ঞতা',
            avatar: 'https://images.unsplash.com/photo-1559839734-2b71ea197ec2?auto=format&fit=crop&w=500&q=80'
          },
          {
            name: 'আব্দুল্লাহ আল মামুন',
            role: 'রসায়ন ও ইংরেজি (DU)',
            exp: '৯ বছরের অভিজ্ঞতা',
            avatar: 'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?auto=format&fit=crop&w=500&q=80'
          }
        ]
      },
      testimonialsSection: {
        heading: 'আমাদের কৃতী শিক্ষার্থীদের অনুভূতি',
        subheading: 'যাদের সাফল্যে আমরা গর্বিত।',
        items: [
          {
            name: 'মেহেদী হাসান (ঢাকা মেডিকেল)',
            tag: 'মেডিকেল ভর্তি ব্যাচ',
            quote: 'সাপ্তাহিক মডেল টেস্ট আর স্যারদের অনুপ্রেরণাই আমাকে ঢাকা মেডিকেলে চান্স পেতে সবচেয়ে বড় ভূমিকা রেখেছে।'
          },
          {
            name: 'তাসমিয়া আক্তার (BUET)',
            tag: 'ইঞ্জিনিয়ারিং ব্যাচ',
            quote: 'প্রতিটি কনসেপ্টের গভীর বিশ্লেষণ এবং সলভ ক্লাসগুলো ছিল অসাধারণ।'
          }
        ]
      },
      faqSection: {
        heading: 'অভিভাবক ও শিক্ষার্থীদের সাধারণ প্রশ্ন',
        items: [
          {
            q: 'ক্লাস মিস করলে ব্যাকআপ ক্লাসের ব্যবস্থা আছে কি?',
            a: 'হ্যাঁ, কোনো শিক্ষার্থী অসুস্থতা বা জরুরি কারণে ক্লাস মিস করলে রেকর্ডেড ভিডিও ও সলভ ক্লাসের সুযোগ পাবে।'
          },
          {
            q: 'অনলাইনে কি ভর্তি হওয়া যাবে?',
            a: 'অবশ্যই, নিচের অনলাইন ভর্তি ফর্ম পূরণ করে সাবমিট করলেই আপনার ব্যাচ বুকিং সম্পন্ন হয়ে যাবে।'
          }
        ]
      },
      formSection: {
        heading: 'অনলাইন কোচিং ভর্তি ফর্ম',
        subheading: 'আপনার পছন্দের ব্যাচে আসন নিশ্চিত করতে নিচের তথ্যগুলো পূরণ করুন।',
        activeFormId: 'coaching-admission-form',
        paymentNote: 'ভর্তি ফি প্রদানের পর অফিস থেকে আইডি কার্ড ও ক্লাস রুটিন সংগ্রহ করতে পারবেন।'
      },
      ctaSection: {
        title: 'ফ্রি ডেমো ক্লাস ও স্কলারশিপ পরীক্ষার জন্য আজই আবেদন করুন!',
        subtitle: 'বিস্তারিত জানতে সরাসরি কল করুন অথবা অফিসে ভিজিট করুন।',
        btnText: 'ভর্তি ফর্ম পূরণ করুন',
        btnLink: '#enroll-form'
      },
      footer: {
        columnCount: 3,
        aboutText: `${nameBn} — মেধা, পরিশ্রম ও সঠিক গাইডলাইনের মাধ্যমে সেরা সাফল্যের বিশ্বস্ত সঙ্গী।`,
        address,
        phone,
        email,
        copyright: `© ${new Date().getFullYear()} ${nameBn}। সর্বস্বত্ব সংরক্ষিত।`,
        bottomRightText: 'Powered by WebCMS Multi-Tenant',
        social: { facebook: 'https://facebook.com', youtube: 'https://youtube.com', whatsapp: `https://wa.me/88${phone.replace(/[^0-9]/g, '')}` },
        quickLinks: [
          { label: 'ব্যাচ রুটিন', url: '/p/batch-routine' },
          { label: 'স্কলারশিপ পরীক্ষা', url: '/p/scholarship-info' }
        ],
        columns: [
          {
            id: 'col-about',
            title: nameBn,
            type: 'about',
            content: `${nameBn} — মেধা, পরিশ্রম ও সঠিক গাইডলাইনের মাধ্যমে সেরা সাফল্যের বিশ্বস্ত সঙ্গী।`
          },
          {
            id: 'col-links',
            title: 'প্রয়োজনীয় লিংক',
            type: 'links',
            links: [
              { label: 'ব্যাচ রুটিন', url: '/p/batch-routine' },
              { label: 'স্কলারশিপ পরীক্ষা', url: '/p/scholarship-info' }
            ]
          },
          {
            id: 'col-contact',
            title: 'যোগাযোগ',
            type: 'contact',
            content: ''
          }
        ]
      },
      seo: {
        browserTitle: `${nameBn} | একাডেমিক ও এডমিশন কোচিং`,
        metaDescription: `${nameBn}-এ HSC, SSC, মেডিকেল ও বিশ্ববিদ্যালয় ভর্তি প্রস্তুতির সেরা ব্যাচে ভর্তি চলছে।`,
        metaKeywords: `${nameBn}, কোচিং সেন্টার, এডমিশন কোচিং, অনলাইন ভর্তি ফর্ম`,
        faviconUrl: '',
        ogImage: '',
        robots: 'index, follow',
        googleAnalyticsId: '',
        googleSiteVerification: ''
      }
    },
    pages: [
      {
        id: 'batch-routine',
        title: 'ক্লাস রুটিন ও ব্যাচের সময়সূচি',
        slug: 'batch-routine',
        status: 'published',
        template: 'standard',
        featuredImage: '',
        content: `<h2>সাপ্তাহিক ক্লাস ও পরীক্ষার রুটিন</h2><p>সকাল শিফট: সকাল ৮:০০ টা — ১১:৩০ টা | বিকাল শিফট: বিকাল ৩:০০ টা — ৬:৩০ টা। প্রতি শুক্রবার সাপ্তাহিক মডেল টেস্ট অনুষ্ঠিত হয়।</p>`,
        embeddedFormId: 'coaching-admission-form',
        seo: {
          browserTitle: `ক্লাস রুটিন | ${nameBn}`,
          metaDescription: `${nameBn} এর সকল ব্যাচের সাপ্তাহিক ক্লাস ও পরীক্ষার রুটিন।`,
          metaKeywords: 'ব্যাচ রুটিন, কোচিং সময়সূচি',
          faviconUrl: '',
          robots: 'index, follow',
          schemaType: 'WebPage'
        }
      },
      {
        id: 'scholarship-info',
        title: 'মেধাবৃত্তি ও স্কলারশিপ তথ্য',
        slug: 'scholarship-info',
        status: 'published',
        template: 'standard',
        featuredImage: '',
        content: `<h2>স্কলারশিপ ও ফ্রি অ্যাডমিশন টেস্ট</h2><p>GPA-5 প্রাপ্ত এবং মেধাবৃত্তি পরীক্ষায় উত্তীর্ণ শিক্ষার্থীদের জন্য ৫০% পর্যন্ত ফি ছাড় রয়েছে।</p>`,
        embeddedFormId: 'coaching-admission-form',
        seo: {
          browserTitle: `মেধাবৃত্তি তথ্য | ${nameBn}`,
          metaDescription: `${nameBn} মেধাবৃত্তি পরীক্ষার তথ্য ও আবেদন ফর্ম।`,
          metaKeywords: 'মেধাবৃত্তি, কোচিং স্কলারশিপ',
          faviconUrl: '',
          robots: 'index, follow',
          schemaType: 'WebPage'
        }
      }
    ],
    forms: [
      {
        id: 'coaching-admission-form',
        title: 'কোচিং সেন্টার অনলাইন ভর্তি ফর্ম',
        submitBtnText: 'ভর্তি আবেদন জমা দিন',
        successMessage: 'অভিনন্দন! আপনার ভর্তি আবেদনটি গ্রহণ করা হয়েছে। শীঘ্রই SMS/কল এর মাধ্যমে নিশ্চিত করা হবে।',
        fields: [
          { id: 'studentName', label: 'শিক্ষার্থীর নাম', type: 'text', required: true, placeholder: 'পূর্ণ নাম লিখুন' },
          { id: 'guardianPhone', label: 'অভিভাবক / শিক্ষার্থীর মোবাইল', type: 'tel', required: true, placeholder: '018XXXXXXXX' },
          { id: 'schoolCollege', label: 'বর্তমান স্কুল / কলেজের নাম', type: 'text', required: true, placeholder: 'যেমন: নটর ডেম কলেজ' },
          {
            id: 'batch',
            label: 'ব্যাচ নির্বাচন করুন',
            type: 'select',
            required: true,
            options: [
              'HSC বিজ্ঞান একাডেমিক ব্যাচ',
              'মেডিকেল ও ভার্সিটি এডমিশন ব্যাচ',
              'SSC (৯ম-১০ম) সুপার কেয়ার ব্যাচ',
              'ফ্রি স্কলারশিপ মডেল টেস্ট'
            ]
          },
          {
            id: 'shift',
            label: 'পছন্দের শিফট',
            type: 'select',
            required: true,
            options: ['সকাল শিফট', 'বিকাল শিফট', 'অনলাইন লাইভ ব্যাচ']
          },
          { id: 'photoUrl', label: 'শিক্ষার্থীর ছবি আপলোড (ঐচ্ছিক)', type: 'image', required: false },
          { id: 'address', label: 'বর্তমান ঠিকানা', type: 'textarea', required: false, placeholder: 'বাসা/রোড/এলাকা...' }
        ]
      }
    ]
  };
}

