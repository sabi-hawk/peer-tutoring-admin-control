import mongoose, { Document, Schema } from "mongoose";

export interface ISettings extends Document {
  itemsLabel: string; // e.g., "Services", "Items", "Products"
  categoriesLabel: string; // e.g., "Industries", "Categories", "Types"
  createdAt: Date;
  updatedAt: Date;
}

const SettingsSchema = new Schema<ISettings>(
  {
    itemsLabel: {
      type: String,
      default: "Items",
      required: true,
    },
    categoriesLabel: {
      type: String,
      default: "Categories",
      required: true,
    },
  },
  {
    timestamps: true,
  }
);

// Ensure only one settings document exists
SettingsSchema.statics.getSettings = async function () {
  let settings = await this.findOne();
  if (!settings) {
    settings = await this.create({
      itemsLabel: "Items",
      categoriesLabel: "Categories",
    });
  }
  return settings;
};

export default mongoose.models.Settings ||
  mongoose.model<ISettings>("Settings", SettingsSchema);

