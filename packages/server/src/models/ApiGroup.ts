/**
 * ApiGroup model - Tree structure for organizing API endpoints
 */
import { prop, modelOptions, index } from '@typegoose/typegoose';
import { Types } from 'mongoose';

@index({ project: 1, parent: 1, sort: 1 })
@modelOptions({
  schemaOptions: {
    collection: 'api_groups',
    timestamps: true,
  },
  options: {
    allowMixed: 0,
  },
})
export class ApiGroupClass {
  @prop({ type: String, required: true, trim: true, minlength: 1, maxlength: 100  })
  name!: string;

  @prop({ required: true, type: () => Types.ObjectId, ref: 'ProjectClass' })
  project!: Types.ObjectId;

  @prop({ type: () => Types.ObjectId, ref: 'ApiGroupClass', default: null })
  parent?: Types.ObjectId | null;

  @prop({ type: () => [Types.ObjectId], ref: 'ApiGroupClass', default: [] })
  children!: Types.Array<Types.ObjectId>;

  @prop({ type: Number, default: 0  })
  sort!: number;

  @prop({ type: String, trim: true, maxlength: 500  })
  description?: string;

  @prop({ type: Boolean, default: false  })
  isExpanded!: boolean;
}
