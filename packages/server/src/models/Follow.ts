/**
 * Follow model - User's followed projects (YApi style)
 */
import { prop, modelOptions, index } from '@typegoose/typegoose';
import { Types } from 'mongoose';

@index({ uid: 1 })
@index({ projectId: 1 })
@modelOptions({
  schemaOptions: {
    collection: 'follows',
    timestamps: { createdAt: 'addTime', updatedAt: 'upTime' },
  },
  options: {
    allowMixed: 0,
  },
})
export class FollowClass {
  @prop({ required: true, type: () => Types.ObjectId, ref: 'UserClass' })
  uid!: Types.ObjectId;

  @prop({ required: true, type: () => Types.ObjectId, ref: 'ProjectClass' })
  projectId!: Types.ObjectId;

  @prop({ required: true, trim: true, maxlength: 200 })
  projectName!: string;

  @prop({ default: '' })
  icon!: string;

  @prop({ default: '' })
  color!: string;

  @prop({ default: 0 })
  addTime!: number;

  @prop({ default: 0 })
  upTime!: number;
}
