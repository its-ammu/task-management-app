const mongoose = require('mongoose');

const categorySchema = new mongoose.Schema({
  name: {
    type: String,
    required: [true, 'Category name is required'],
    trim: true,
    maxlength: [50, 'Category name cannot be more than 50 characters']
  },
  description: {
    type: String,
    trim: true,
    maxlength: [200, 'Description cannot be more than 200 characters']
  },
  color: {
    type: String,
    default: '#3B82F6', // Default blue color
    match: [/^#[0-9A-F]{6}$/i, 'Color must be a valid hex color']
  },
  icon: {
    type: String,
    default: 'folder',
    maxlength: [30, 'Icon name cannot be more than 30 characters']
  },
  user: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true
  },
  isDefault: {
    type: Boolean,
    default: false
  },
  taskCount: {
    type: Number,
    default: 0,
    min: [0, 'Task count cannot be negative']
  }
}, {
  timestamps: true
});

// Index for better query performance
categorySchema.index({ user: 1, name: 1 }, { unique: true });

// Pre-save middleware to ensure only one default category per user
categorySchema.pre('save', async function(next) {
  if (this.isDefault) {
    await this.constructor.updateMany(
      { user: this.user, _id: { $ne: this._id } },
      { isDefault: false }
    );
  }
  next();
});

// Static method to get or create default category
categorySchema.statics.getOrCreateDefault = async function(userId) {
  let defaultCategory = await this.findOne({ user: userId, isDefault: true });
  
  if (!defaultCategory) {
    defaultCategory = await this.create({
      name: 'General',
      description: 'Default category for tasks',
      color: '#6B7280',
      icon: 'folder',
      user: userId,
      isDefault: true
    });
  }
  
  return defaultCategory;
};

// Method to update task count
categorySchema.methods.updateTaskCount = async function() {
  const Task = mongoose.model('Task');
  const count = await Task.countDocuments({ category: this._id });
  this.taskCount = count;
  return this.save();
};

module.exports = mongoose.model('Category', categorySchema);
