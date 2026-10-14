const mongoose = require("mongoose");

const GallerySchema = new mongoose.Schema(
  {
    url: {
      type: String,
      required: true,
      trim: true,
    },
    category: {
      type: String,
      required: true,
      trim: true,
    },
    title: {
      type: String,
      trim: true,
      default: "",
    },
    showInHome: {
      type: Boolean,
      default: false,
    },
    showInGallery: {
      type: Boolean,
      default: true,
    },
    // Store the R2 key separately so deleteFromS3 is always reliable
    // even if R2_PUBLIC_URL changes later.
    r2Key: {
      type: String,
      trim: true,
    },
    // Original filename for reference
    originalName: {
      type: String,
      trim: true,
    },
    // Display order within category (lower = first)
    sortOrder: {
      type: Number,
      default: 0,
    },
  },
  { timestamps: true },
);

// Index for fast category + home/gallery queries
GallerySchema.index({ category: 1, showInHome: 1 });
GallerySchema.index({ category: 1, showInGallery: 1 });

module.exports = mongoose.model("Gallery", GallerySchema);
