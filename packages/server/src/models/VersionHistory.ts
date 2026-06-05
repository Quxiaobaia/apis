/**
 * VersionHistory model using Typegoose
 */
import { prop, modelOptions, index } from '@typegoose/typegoose';
import { Types, Schema as MongooseSchema } from 'mongoose';

@index({ targetType: 1, targetId: 1, createdAt: -1 })
@index({ author: 1 })
@modelOptions({
  schemaOptions: {
    collection: 'version_histories',
    timestamps: true,
  },
  options: {
    allowMixed: 0,
  },
})
export class VersionHistoryClass {
  @prop({ type: String, required: true,
    enum: ['endpoint', 'schema', 'project'],
   })
  targetType!: 'endpoint' | 'schema' | 'project';

  @prop({ required: true, type: () => Types.ObjectId })
  targetId!: Types.ObjectId;

  @prop({ required: true, type: () => Types.ObjectId, ref: 'UserClass' })
  author!: Types.ObjectId;

  @prop({ type: String, required: true,
    enum: ['create', 'update', 'delete', 'restore'],
   })
  action!: 'create' | 'update' | 'delete' | 'restore';

  @prop({ required: true, type: MongooseSchema.Types.Mixed })
  snapshot!: Record<string, unknown>;

  @prop({ type: MongooseSchema.Types.Mixed })
  diff?: Record<string, unknown>;

  @prop({ type: () => Types.ObjectId, ref: 'VersionHistoryClass' })
  previousVersion?: Types.ObjectId;

  @prop({ type: String, trim: true, maxlength: 500  })
  message?: string;
}
