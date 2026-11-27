import * as migration_20260722_100927_wordpress_import_fields from './20260722_100927_wordpress_import_fields'
import * as migration_20260724_120500_blog_wordpress_status from './20260724_120500_blog_wordpress_status'
import * as migration_20260724_130000_blog_review_seo_fields from './20260724_130000_blog_review_seo_fields'
import * as migration_20260724_131500_media_description from './20260724_131500_media_description'
import * as migration_20260727_000000_user_profile_fields from './20260727_000000_user_profile_fields'
import * as migration_20260727_010000_goldcategories from './20260727_010000_goldcategories'
import * as migration_20260727_160000_static_seo from './20260727_160000_static_seo'
import * as migration_20260727_170000_static_seo_image_details from './20260727_170000_static_seo_image_details'
import * as migration_20260728_120000_orders from './20260728_120000_orders'
import * as migration_20260803_000000_google_user_auth from './20260803_000000_google_user_auth'
import * as migration_20260803_010000_admin_profile_fields from './20260803_010000_admin_profile_fields'
import * as migration_20260804_120000_static_seo_source_tags from './20260804_120000_static_seo_source_tags'
import * as migration_20260804_130000_buying_gold_rate from './20260804_130000_buying_gold_rate'
import * as migration_20260806_120000_product_image_storage from './20260806_120000_product_image_storage'
import * as migration_20260821_094225_aeo_004_faq_library from './20260821_094225_aeo_004_faq_library'
import * as migration_20260821_101500_existing_service_faq_sets from './20260821_101500_existing_service_faq_sets'
import * as migration_20260824_120000_admin_auth_hardening from './20260824_120000_admin_auth_hardening'

export const migrations = [
  {
    up: migration_20260722_100927_wordpress_import_fields.up,
    down: migration_20260722_100927_wordpress_import_fields.down,
    name: '20260722_100927_wordpress_import_fields',
  },
  {
    up: migration_20260724_120500_blog_wordpress_status.up,
    down: migration_20260724_120500_blog_wordpress_status.down,
    name: '20260724_120500_blog_wordpress_status',
  },
  {
    up: migration_20260724_130000_blog_review_seo_fields.up,
    down: migration_20260724_130000_blog_review_seo_fields.down,
    name: '20260724_130000_blog_review_seo_fields',
  },
  {
    up: migration_20260724_131500_media_description.up,
    down: migration_20260724_131500_media_description.down,
    name: '20260724_131500_media_description',
  },
  {
    up: migration_20260727_000000_user_profile_fields.up,
    down: migration_20260727_000000_user_profile_fields.down,
    name: '20260727_000000_user_profile_fields',
  },
  {
    up: migration_20260727_010000_goldcategories.up,
    down: migration_20260727_010000_goldcategories.down,
    name: '20260727_010000_goldcategories',
  },
  {
    up: migration_20260727_160000_static_seo.up,
    down: migration_20260727_160000_static_seo.down,
    name: '20260727_160000_static_seo',
  },
  {
    up: migration_20260727_170000_static_seo_image_details.up,
    down: migration_20260727_170000_static_seo_image_details.down,
    name: '20260727_170000_static_seo_image_details',
  },
  {
    up: migration_20260728_120000_orders.up,
    down: migration_20260728_120000_orders.down,
    name: '20260728_120000_orders',
  },
  {
    up: migration_20260803_000000_google_user_auth.up,
    down: migration_20260803_000000_google_user_auth.down,
    name: '20260803_000000_google_user_auth',
  },
  {
    up: migration_20260803_010000_admin_profile_fields.up,
    down: migration_20260803_010000_admin_profile_fields.down,
    name: '20260803_010000_admin_profile_fields',
  },
  {
    up: migration_20260804_120000_static_seo_source_tags.up,
    down: migration_20260804_120000_static_seo_source_tags.down,
    name: '20260804_120000_static_seo_source_tags',
  },
  {
    up: migration_20260804_130000_buying_gold_rate.up,
    down: migration_20260804_130000_buying_gold_rate.down,
    name: '20260804_130000_buying_gold_rate',
  },
  {
    up: migration_20260806_120000_product_image_storage.up,
    down: migration_20260806_120000_product_image_storage.down,
    name: '20260806_120000_product_image_storage',
  },
  {
    up: migration_20260821_094225_aeo_004_faq_library.up,
    down: migration_20260821_094225_aeo_004_faq_library.down,
    name: '20260821_094225_aeo_004_faq_library',
  },
  {
    up: migration_20260821_101500_existing_service_faq_sets.up,
    down: migration_20260821_101500_existing_service_faq_sets.down,
    name: '20260821_101500_existing_service_faq_sets',
  },
  {
    up: migration_20260824_120000_admin_auth_hardening.up,
    down: migration_20260824_120000_admin_auth_hardening.down,
    name: '20260824_120000_admin_auth_hardening',
  },
]
