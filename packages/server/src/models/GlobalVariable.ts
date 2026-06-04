/**
 * GlobalVariable model - 跨项目全局变量
 */
import { prop, modelOptions, index } from '@typegoose/typegoose';
import { Types } from 'mongoose';

@index({ user: 1, key: 1 }, { unique: true })
@index({ user: 1 })
@modelOptions({
  schemaOptions: {
    collection: 'global_variables',
    timestamps: true,
  },
  options: {
    allowMixed: 0,
  },
})
export class GlobalVariableClass {
  @prop({ required: true, type: () => Types.ObjectId, ref: 'UserClass' })
  user!: Types.ObjectId;

  @prop({ required: true, trim: true })
  key!: string;

  @prop({ required: true, default: '' })
  value!: string;

  @prop({ default: '' })
  description!: string;

  @prop({ default: false })
  isSecret!: boolean;

  @prop({ default: 0 })
  sort!: number;
}
