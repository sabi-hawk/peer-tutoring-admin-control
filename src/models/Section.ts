import mongoose, { Schema, Document } from "mongoose";

// Feature item interface for Features section
export interface IFeature {
  icon?: string;
  title: string;
  description: string;
}

// Contact info interface for Contact section
export interface IContactInfo {
  email?: string;
  phone?: string;
  address?: string;
}

// Card item interface for Cards section (testimonials/reviews)
export interface ICardItem {
  quote?: string;
  author?: string;
  role?: string;
  company?: string;
}

// Section content interface that includes all possible fields from all section types
// This allows flexibility while maintaining type safety for known fields
export interface ISectionContent {
  // Common fields (used by all or most sections)
  title?: string;
  description?: string;
  backgroundColor?: string;
  backgroundColorOpacity?: number;
  textColor?: string;

  // Hero section specific fields
  subtitle?: string;
  image?: string;
  buttonText?: string;
  buttonLink?: string;
  secondaryButtonText?: string;
  secondaryButtonLink?: string;
  titleUnderline?: boolean;

  // Item list section specific fields (also used by cards section)
  items?: IFeature[] | ICardItem[];
  cardBackgroundColor?: string;
  cardTextColor?: string;
  cardBorderColor?: string;

  // Stats section specific fields
  stats?: Array<{
    number: string;
    title: string;
    description: string;
  }>;

  // TwoColumn section specific fields
  leftContent?: string;
  rightContent?: string;

  // Category list section specific fields
  categories?: Array<{
    icon?: string;
    name: string;
  }>;

  // About section specific fields
  aboutImage?: string;
  aboutText?: string;
  aboutLink?: string;
  aboutLinkText?: string;

  // Highlights section specific fields
  highlights?: Array<{
    image?: string;
    title: string;
    description: string;
  }>;

  // Logos section specific fields
  logos?: Array<{
    logo?: string;
    name?: string;
  }>;

  // Tools section specific fields
  tools?: Array<{
    name?: string;
    icon?: string;
  }>;

  // Cards section specific fields
  showStars?: boolean;

  // Legacy fields (for backward compatibility)
  features?: IFeature[];
  images?: string[];
  contactInfo?: IContactInfo;

  // Allow additional fields for future extensibility
  [key: string]: unknown;
}

export interface ISection extends Document {
  pageId?: mongoose.Types.ObjectId;
  itemId?: mongoose.Types.ObjectId;
  categoryId?: mongoose.Types.ObjectId;
  type:
    | "hero"
    | "item-list"
    | "stats"
    | "category-list"
    | "about"
    | "highlights"
    | "cta"
    | "footer"
    | "features"
    | "cards"
    | "portfolio"
    | "tools"
    | "blog"
    | "process"
    | "faq"
    | "logos";
  content: ISectionContent;
  order: number;
  isActive: boolean;
  createdAt: Date;
  updatedAt: Date;
}

const SectionSchema: Schema = new Schema(
  {
    pageId: {
      type: Schema.Types.ObjectId,
      ref: "Page",
      required: function () {
        return !this.itemId && !this.categoryId;
      },
    },
    itemId: {
      type: Schema.Types.ObjectId,
      ref: "Item",
      required: function () {
        return !this.pageId && !this.categoryId;
      },
    },
    categoryId: {
      type: Schema.Types.ObjectId,
      ref: "Category",
      required: function () {
        return !this.pageId && !this.itemId;
      },
    },
    type: {
      type: String,
      enum: [
        "hero",
        "item-list",
        "stats",
        "category-list",
        "about",
        "highlights",
        "cta",
        "footer",
        "features",
        "cards",
        "portfolio",
        "tools",
        "blog",
        "process",
        "faq",
        "logos",
      ],
      required: [true, "Section type is required"],
    },
    content: {
      type: Schema.Types.Mixed,
      default: {},
    },
    order: {
      type: Number,
      default: 0,
    },
    isActive: {
      type: Boolean,
      default: true,
    },
  },
  {
    timestamps: true,
  }
);

// Delete the model from cache if it exists to ensure fresh schema
if (mongoose.models.Section) {
  delete mongoose.models.Section;
}

export default mongoose.model<ISection>("Section", SectionSchema);
