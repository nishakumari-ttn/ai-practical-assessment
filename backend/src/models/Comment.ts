import mongoose, { Schema, type InferSchemaType, type Model, type Types } from 'mongoose';

const commentSchema = new Schema(
  {
    ticketId: {
      type: Schema.Types.ObjectId,
      ref: 'Ticket',
      required: true,
      index: true,
    },
    message: {
      type: String,
      required: true,
      trim: true,
      minlength: 1,
    },
    createdBy: {
      type: Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
  },
  {
    collection: 'comments',
    timestamps: { createdAt: true, updatedAt: false },
  },
);

commentSchema.index({ ticketId: 1, createdAt: 1 });

export type IComment = InferSchemaType<typeof commentSchema> & {
  _id: Types.ObjectId;
  createdAt: Date;
};

export const Comment: Model<IComment> =
  mongoose.models.Comment ?? mongoose.model<IComment>('Comment', commentSchema);
