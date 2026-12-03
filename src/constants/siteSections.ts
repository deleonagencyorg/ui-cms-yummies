export interface SectionTextField {
  key: string
  label: string
  help?: string
  textarea?: boolean
  image?: boolean
  type?: 'text' | 'url' | 'color'
}

export interface SectionTextGroup {
  id: string
  title: string
  description: string
  fields: SectionTextField[]
}

export type SiteVariantMap<T> = Record<string, T> & { default: T }

export function pickVariant<T>(map: SiteVariantMap<T>, siteTemplate: string | undefined): T {
  return (siteTemplate && map[siteTemplate]) || map.default
}

export const HOME_TEXT_GROUPS: Record<string, SectionTextGroup> = {
  products: {
    id: 'products',
    title: 'Products section',
    description: 'Title and subtitle shown above the products on the home page and the products page.',
    fields: [
      { key: 'home.products.title', label: 'Section title' },
      { key: 'home.products.subtitle', label: 'Subtitle', help: 'Only some sites show it.' },
      { key: 'home.products.view_all', label: 'View all button' },
    ],
  },
  recipes: {
    id: 'recipes',
    title: 'Recipes section',
    description: 'Title, subtitle and button of the recipes block on the home page.',
    fields: [
      { key: 'recipes.home.title', label: 'Section title', textarea: true },
      { key: 'recipes.home.subtitle', label: 'Subtitle' },
      { key: 'recipes.home.view_more', label: 'View more button' },
    ],
  },
  videos: {
    id: 'videos',
    title: 'Recipe videos',
    description: 'Videos shown in the home carousel. Managed in the list below.',
    fields: [],
  },
  brands: {
    id: 'brands',
    title: 'Brands section',
    description: 'Title shown above the brands carousel and the button on the Brands page.',
    fields: [
      { key: 'home.brands.title', label: 'Section title' },
      { key: 'home.brands.button', label: 'Brands page button', help: 'Button under each brand logo (e.g. Learn more).' },
    ],
  },
  newProducts: {
    id: 'newProducts',
    title: 'New products',
    description: 'Title of the new products block. The products shown are the ones marked as New in Products. Floating chips are managed below.',
    fields: [
      { key: 'home.new_products.tagtitle', label: 'Small highlighted word' },
      { key: 'home.new_products.title', label: 'Section title' },
    ],
  },
  quiz: {
    id: 'quiz',
    title: 'Quiz invitation',
    description: 'Block that invites people to take the quiz.',
    fields: [
      { key: 'home.quiz.title', label: 'Title' },
      { key: 'home.quiz.description', label: 'Description', textarea: true },
      { key: 'home.quiz.button', label: 'Button text' },
      { key: 'home.quiz.urlButton', label: 'Button link' },
    ],
  },
  social: {
    id: 'social',
    title: 'Social networks',
    description: 'Texts of the social networks block. The Instagram posts are managed in Descúbrenos.',
    fields: [
      { key: 'home.socialmedia.phrase', label: 'Follow-us phrase', help: 'Line next to the social icons under the home banner.' },
      { key: 'home.socialmedia.tagtitle', label: 'Small highlighted word' },
      { key: 'home.socialmedia.title', label: 'Section title' },
      { key: 'home.socialmedia.description', label: 'Description', textarea: true },
      { key: 'home.socialmedia.newsletter', label: 'Newsletter line', textarea: true },
    ],
  },
  delivery: {
    id: 'delivery',
    title: 'Where to find us',
    description: 'Title of the delivery apps carousel.',
    fields: [
      { key: 'home.delivery.delivery_title', label: 'Title' },
      { key: 'home.delivery.delivery_sub_title', label: 'Subtitle' },
      { key: 'home.delivery.delivery_button', label: 'Button text' },
      { key: 'home.delivery.delivery_url', label: 'Button link', type: 'url' },
    ],
  },
  gallery: {
    id: 'gallery',
    title: 'Gallery section',
    description: 'Title of the gallery block. The images are managed in Gallery.',
    fields: [
      { key: 'home.gallery.title', label: 'Section title' },
      { key: 'home.gallery.subtitle', label: 'Subtitle' },
    ],
  },
  whereToBuy: {
    id: 'whereToBuy',
    title: 'Where to buy',
    description: 'Stores and apps shown in the "Where to buy" carousel and window.',
    fields: [],
  },
  newsletter: {
    id: 'newsletter',
    title: 'Newsletter',
    description: 'Subscription block shown on the home page and reused by the site.',
    fields: [
      { key: 'home.newsletter.placeholder', label: 'Email field placeholder' },
      { key: 'home.newsletter.buttonText', label: 'Button text' },
    ],
  },
  cardVideo: {
    id: 'cardVideo',
    title: 'Video feature card',
    description: 'Text, video source, and background color for the home page video card.',
    fields: [
      { key: 'cardVideo.badge', label: 'Badge' },
      { key: 'cardVideo.title', label: 'Title' },
      { key: 'cardVideo.titleHighlight', label: 'Highlighted title' },
      { key: 'cardVideo.description1', label: 'First description', textarea: true },
      { key: 'cardVideo.description2', label: 'Second description', textarea: true },
      { key: 'cardVideo.videoSrc', label: 'Video URL', type: 'url' },
      { key: 'cardVideo.backgroundColor', label: 'Background color', type: 'color' },
    ],
  },
  cardQuiz: {
    id: 'cardQuiz',
    title: 'Quiz feature card',
    description: 'Text, image or video source, and background color for the home page quiz card.',
    fields: [
      { key: 'cardQuiz.badge', label: 'Badge' },
      { key: 'cardQuiz.title', label: 'Title' },
      { key: 'cardQuiz.titleHighlight', label: 'Highlighted title' },
      { key: 'cardQuiz.description1', label: 'Description', textarea: true },
      { key: 'cardQuiz.titleButton', label: 'Button text' },
      { key: 'cardQuiz.imageSrc', label: 'Image or video URL', type: 'url' },
      { key: 'cardQuiz.backgroundColor', label: 'Background color', type: 'color' },
    ],
  },
  textHome: {
    id: 'textHome',
    title: 'Home introduction',
    description: 'Introduction text displayed on the home page.',
    fields: [
      { key: 'home.text_home.since', label: 'Since', help: 'Only some sites show it.' },
      { key: 'home.text_home.title', label: 'Title' },
      { key: 'home.text_home.subtitle', label: 'Highlighted subtitle' },
      { key: 'home.text_home.description', label: 'Description', textarea: true },
      { key: 'home.text_home.description2', label: 'Additional description', textarea: true },
      { key: 'home.text_home.button', label: 'Primary button text' },
      { key: 'home.text_home.button2', label: 'Secondary button text' },
    ],
  },
}

export interface HomeSectionDefinition {
  key: string
  label: string
}

export const HOME_SECTION_OPTIONS: HomeSectionDefinition[] = [
  { key: 'products', label: 'Products section' },
  { key: 'recipes', label: 'Recipes section' },
  { key: 'videos', label: 'Recipe videos' },
  { key: 'brands', label: 'Brands section' },
  { key: 'newProducts', label: 'New products' },
  { key: 'quiz', label: 'Quiz invitation' },
  { key: 'social', label: 'Social networks' },
  { key: 'delivery', label: 'Where to find us' },
  { key: 'gallery', label: 'Gallery section' },
  { key: 'whereToBuy', label: 'Where to buy' },
  { key: 'newsletter', label: 'Newsletter' },
  { key: 'cardVideo', label: 'Video feature card' },
  { key: 'cardQuiz', label: 'Quiz feature card' },
  { key: 'textHome', label: 'Home introduction' },
  { key: 'games', label: 'Games' },
  { key: 'backToSchool', label: 'Back-to-school promotion' },
]

export const HOME_SECTION_KEYS = HOME_SECTION_OPTIONS.map((option) => option.key)

export const ABOUT_TEXT_GROUPS: SectionTextGroup[] = [
  {
    id: 'header',
    title: 'Header',
    description: 'Title and introduction at the top of the About us page.',
    fields: [
      { key: 'about_us.title', label: 'Title' },
      { key: 'about_us.subtitle', label: 'Highlighted subtitle' },
      { key: 'about_us.intro', label: 'Introduction', textarea: true },
    ],
  },
  {
    id: 'closing',
    title: 'Closing',
    description: 'Text shown after the history timeline.',
    fields: [{ key: 'about_us.conclusion', label: 'Closing text', textarea: true }],
  },
]

export const MESSAGE_FIELDS: SectionTextField[] = [
  { key: 'form_validation.required', label: 'Required field', help: 'Shown when a required field is empty.' },
  { key: 'form_validation.invalid_email', label: 'Invalid email', help: 'Shown when the email format is wrong.' },
  { key: 'form_validation.password_min', label: 'Password too short' },
  { key: 'form_validation.passwords_not_match', label: 'Passwords do not match' },
  { key: 'subscribe.success', label: 'Subscription confirmed', help: 'Shown after subscribing to the newsletter.' },
  { key: 'errors.product_not_found', label: 'Product not found', help: 'Shown when a product page does not exist.' },
]

export const NOT_FOUND_FIELDS: SectionTextField[] = [
  { key: 'not_found.code', label: 'Big number', help: 'Usually 404.' },
  { key: 'not_found.title', label: 'Title' },
  { key: 'not_found.description', label: 'Description', textarea: true },
  { key: 'not_found.go_home', label: 'Go home button' },
  { key: 'not_found.explore_products', label: 'Explore products button' },
  { key: 'not_found.products_title', label: 'Suggested products title' },
  { key: 'not_found.products_description', label: 'Suggested products description', textarea: true },
]

export const PRODUCTS_PAGE_FIELDS: SectionTextField[] = [
  { key: 'products.page.hero_title', label: 'Hero title' },
  { key: 'products.page.hero_subtitle', label: 'Hero subtitle' },
  { key: 'products.page.hero_button', label: 'Hero button' },
  { key: 'products.page.section_title', label: 'Section title' },
  { key: 'products.page.empty', label: 'Empty state' },
  { key: 'products.page.filter_all', label: 'All filter' },
  { key: 'products.page.hero_background', label: 'Hero background', image: true },
  { key: 'products.page.hero_chip', label: 'Hero chip', image: true },
  { key: 'products.page.feature_icon_1', label: 'Feature icon 1', image: true },
  { key: 'products.page.feature_icon_2', label: 'Feature icon 2', image: true },
  { key: 'products.page.feature_icon_3', label: 'Feature icon 3', image: true },
  { key: 'products.page.new_badge', label: 'New badge', image: true },
  { key: 'products.page.view_details', label: 'View details button', help: 'Button on each product card.' },
  { key: 'delivery.amazon_buy_url', label: 'Buy button link', help: 'Where the Buy button of the header and product pages goes.' },
  { key: 'products.detail.presentationsTitle', label: 'Presentations title', help: 'Shared title above product sizes on the product detail page.' },
  { key: 'products.detail.presentationsNote', label: 'Presentations note', help: 'Shared note under the presentations block.' },
  { key: 'products.detail.crunchTitle', label: 'Crunch section title', help: 'Shared title of the crunch block. The chip image is set per product.' },
  { key: 'products.detail.crunchDescription', label: 'Crunch section description', textarea: true, help: 'Shared description of the crunch block. Do not put the chip image here.' },
  { key: 'products.detail.flavorsTitle', label: 'Flavors carousel title', help: 'Shared title above the related flavors carousel.' },
  { key: 'products.detail.nutrition_title', label: 'Nutrition title' },
  { key: 'products.detail.similar_empty', label: 'Similar products empty state' },
  { key: 'products.detail.follow_title', label: 'Follow us title' },
  { key: 'products.detail.doubtsTitle', label: 'Doubts block title' },
  { key: 'products.detail.doubtsDescription', label: 'Doubts block description', textarea: true },
  { key: 'products.detail.doubtsButtonText', label: 'Doubts block button text' },
  { key: 'products.detail.doubtsImage', label: 'Doubts block image', image: true, help: 'Shared image for the doubts block (same on every product detail).' },
]

export const BREADCRUMB_FIELDS: SectionTextField[] = [
  { key: 'breadcrumb.home', label: 'Home' },
  { key: 'breadcrumb.products', label: 'Products' },
  { key: 'breadcrumb.recipes', label: 'Recipes' },
  { key: 'breadcrumb.news', label: 'News' },
  { key: 'breadcrumb.health', label: 'Health' },
  { key: 'breadcrumb.contact', label: 'Contact' },
  { key: 'breadcrumb.brands', label: 'Brands' },
  { key: 'breadcrumb.yummiesone', label: 'Yummies One' },
]

export const RECIPES_PAGE_FIELDS: SectionTextField[] = [
  { key: 'recipes.page.title', label: 'Page title' },
  { key: 'recipes.page.hero_button', label: 'Hero button' },
  { key: 'recipes.page.read_more', label: 'Read more' },
  { key: 'recipes.page.no_recipes', label: 'No recipes message' },
  { key: 'recipes.page.no_filter_results', label: 'No filter results' },
  { key: 'recipes.page.search_placeholder', label: 'Search placeholder' },
  { key: 'recipes.page.line_label', label: 'Line filter label' },
  { key: 'recipes.page.category_label', label: 'Category filter label' },
  { key: 'recipes.page.personalize', label: 'Customize button' },
  { key: 'recipes.page.difficulty', label: 'Difficulty label' },
  { key: 'recipes.page.apply_filters', label: 'Apply filters' },
  { key: 'recipes.page.clear_filters', label: 'Clear filters' },
  { key: 'recipes.page.filter_all', label: 'All categories' },
  { key: 'recipes.page.breakfast', label: 'Breakfast' },
  { key: 'recipes.page.brunch', label: 'Brunch' },
  { key: 'recipes.page.lunch', label: 'Lunch' },
  { key: 'recipes.page.dinner', label: 'Dinner' },
  { key: 'recipes.page.snack', label: 'Snack' },
  { key: 'recipes.page.time_all', label: 'Any time' },
  { key: 'recipes.page.time_quick', label: 'Under 15 minutes' },
  { key: 'recipes.page.time_medium', label: '15 to 30 minutes' },
  { key: 'recipes.page.time_long', label: 'Over 30 minutes' },
  { key: 'recipes.difficulty.all', label: 'All difficulties' },
  { key: 'recipes.difficulty.easy', label: 'Easy' },
  { key: 'recipes.difficulty.medium', label: 'Medium' },
  { key: 'recipes.difficulty.hard', label: 'Hard' },
  { key: 'recipes.detail.back', label: 'Back to recipes' },
  { key: 'recipes.detail.share', label: 'Share' },
  { key: 'recipes.detail.copy_link', label: 'Copy link' },
  { key: 'recipes.detail.ingredients', label: 'Ingredients' },
  { key: 'recipes.home.preparation', label: 'Preparation' },
  { key: 'recipes.detail.preparation_time', label: 'Preparation time' },
  { key: 'recipes.detail.servings', label: 'Servings' },
  { key: 'recipes.detail.recommended_product', label: 'Recommended product' },
  { key: 'recipes.detail.view_product', label: 'View product' },
  { key: 'recipes.detail.perfect_ingredient', label: 'Perfect ingredient line' },
  { key: 'recipes.detail.chef_tips', label: 'Chef tips title' },
  { key: 'recipes.detail.related_recipes', label: 'Related recipes' },
  { key: 'recipes.detail.play', label: 'Play video' },
  { key: 'recipes.detail.secret', label: 'Product carousel title' },
  { key: 'recipes.page.load_more', label: 'Load more button' },
  { key: 'recipes.page.loading', label: 'Loading text' },
  { key: 'recipes.page.no_more_recipes', label: 'No more recipes message' },
]

export const HEADER_TEXT_FIELDS: SectionTextField[] = [
  { key: 'navigation.contact_button', label: 'Contact button', help: 'Last item of the menu, links to the contact page.' },
]

export interface FooterFieldDefinition {
  name: FooterTextField
  label: string
  textarea?: boolean
  placeholder?: string
}

export type FooterTextField =
  | 'mainText' | 'description' | 'choose' | 'followUs' | 'contactUs' | 'contactTitle'
  | 'address' | 'hours' | 'phone' | 'email'
  | 'newsletter' | 'newsletterDescription' | 'emailPlaceholder' | 'newsletterButton'
  | 'home' | 'help' | 'mainText2'
  | 'copyright' | 'privacyPolicyText' | 'privacyPolicyUrl'

export const FOOTER_FIELD_GROUPS: { title: string; fields: FooterFieldDefinition[] }[] = [
  {
    title: 'Main texts',
    fields: [
      { name: 'mainText', label: 'Main text' },
      { name: 'mainText2', label: 'Main text (highlighted part)', placeholder: 'conquista' },
      { name: 'description', label: 'Description', textarea: true },
      { name: 'choose', label: '"Choose" title' },
      { name: 'followUs', label: '"Follow us" title' },
      { name: 'contactUs', label: '"Contact us" title' },
      { name: 'contactTitle', label: 'Phone numbers title' },
    ],
  },
  {
    title: 'Contact information',
    fields: [
      { name: 'address', label: 'Address', textarea: true },
      { name: 'hours', label: 'Opening hours' },
      { name: 'phone', label: 'Phone' },
      { name: 'email', label: 'Email' },
    ],
  },
  {
    title: 'Newsletter',
    fields: [
      { name: 'newsletter', label: 'Title' },
      { name: 'newsletterDescription', label: 'Description', textarea: true },
      { name: 'emailPlaceholder', label: 'Email field placeholder' },
      { name: 'newsletterButton', label: 'Button text' },
    ],
  },
  {
    title: 'Column titles',
    fields: [
      { name: 'home', label: '"Links" column title' },
      { name: 'help', label: '"Social networks" column title' },
    ],
  },
  {
    title: 'Legal',
    fields: [
      { name: 'copyright', label: 'Copyright' },
      { name: 'privacyPolicyText', label: 'Privacy policy link text' },
      { name: 'privacyPolicyUrl', label: 'Privacy policy link URL' },
    ],
  },
]

export const ABOUT_LAYOUT: SiteVariantMap<string[]> = {
  taqueritos_gaming: ['story', 'presence', 'experiences', 'cards'],
  default: ['header', 'timeline', 'closing'],
}

export const ABOUT_EXTRA_GROUPS: Record<string, SectionTextGroup> = {
  story: {
    id: 'story',
    title: 'Our story',
    description: 'Title and paragraphs of the first block of the page.',
    fields: [
      { key: 'about_us.section_title', label: 'Title' },
      { key: 'about_us.section_paragraphs', label: 'Paragraphs', textarea: true, help: 'Write each paragraph on its own line.' },
    ],
  },
  presence: {
    id: 'presence',
    title: 'Presence',
    description: 'Block shown next to the map of countries.',
    fields: [
      { key: 'about_us.presence_title', label: 'Title' },
      { key: 'about_us.presence_description', label: 'Description', textarea: true },
    ],
  },
  experiences: {
    id: 'experiences',
    title: 'Experiences',
    description: 'Title and description of the cards block.',
    fields: [
      { key: 'about_us.experiences_title', label: 'Title' },
      { key: 'about_us.experiences_description', label: 'Description', textarea: true },
    ],
  },
  cards: {
    id: 'cards',
    title: 'Experience cards',
    description: 'Texts of the three cards. Their images and links are fixed.',
    fields: [
      { key: 'about_us.cards.products.title', label: 'Products card: title' },
      { key: 'about_us.cards.products.cta', label: 'Products card: button' },
      { key: 'about_us.cards.products.description', label: 'Products card: description', textarea: true },
      { key: 'about_us.cards.challenges.title', label: 'Challenges card: title' },
      { key: 'about_us.cards.challenges.cta', label: 'Challenges card: button' },
      { key: 'about_us.cards.challenges.description', label: 'Challenges card: description', textarea: true },
      { key: 'about_us.cards.recipes.title', label: 'Recipes card: title' },
      { key: 'about_us.cards.recipes.cta', label: 'Recipes card: button' },
      { key: 'about_us.cards.recipes.description', label: 'Recipes card: description', textarea: true },
    ],
  },
}

export interface MenuItemActionOption {
  value: string
  label: string
}

export const MENU_ITEM_ACTIONS: MenuItemActionOption[] = [
  { value: 'where_to_buy', label: 'Open the "Where to buy" window' },
  { value: 'products_menu', label: 'Show the products list' },
  { value: 'games_menu', label: 'Show the games list' },
  { value: 'mobile_only', label: 'Show only in the mobile menu' },
]
