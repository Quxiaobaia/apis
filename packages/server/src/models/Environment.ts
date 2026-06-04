/**
 * Environment model using Typegoose
 */
import { prop, modelOptions, index } from '@typegoose/typegoose';
import { Types } from 'mongoose';

export class EnvironmentVariable {
  @prop({ required: true, trim: true })
  key!: string;

  @prop({ required: true, default: '' })
  value!: string;

  @prop({ default: '' })
  description!: string;

  @prop({ default: false })
  isSecret!: boolean;
}

@index({ project: 1, sort: 1 })
@modelOptions({
  schemaOptions: {
    collection: 'environments',
    timestamps: true,
  },
  options: {
    allowMixed: 0,
  },
})
export class EnvironmentClass {
  @prop({ required: true, trim: true, maxlength: 100 })
  name!: string;

  @prop({ required: true, type: () => Types.ObjectId, ref: 'ProjectClass' })
  project!: Types.ObjectId;

  @prop({ type: () => [EnvironmentVariable], default: [] })
  variables!: Types.Array<EnvironmentVariable>;

  @prop({ trim: true })
  baseUrl?: string;

  @prop({ default: 0 })
  sort!: number;
}
