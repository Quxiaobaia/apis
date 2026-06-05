/**
 * Schema (data model definition) using Typegoose
 */
import { prop, modelOptions, index } from '@typegoose/typegoose';
import { Types, Schema as MongooseSchema } from 'mongoose';

@index({ project: 1, name: 1 })
@modelOptions({
  schemaOptions: {
    collection: 'schemas',
    timestamps: true,
  },
  options: {
    allowMixed: 0,
  },
})
export class SchemaClass {
  @prop({ type: String, required: true, trim: true, maxlength: 200  })
  name!: string;

  @prop({ required: true, type: () => Types.ObjectId, ref: 'ProjectClass' })
  project!: Types.ObjectId;

  @prop({ type: () => Types.ObjectId, ref: 'ApiGroupClass' })
  group?: Types.ObjectId;

  @prop({ required: true, type: MongooseSchema.Types.Mixed })
  definition!: Record<string, unknown>;

  @prop({ type: Number, default: 1  })
  version!: number;

  @prop({ type: () => [Types.ObjectId], ref: 'ApiEndpointClass', default: [] })
  usedBy!: Types.Array<Types.ObjectId>;
}
