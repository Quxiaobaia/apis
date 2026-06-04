/**
 * Log model - Operation logs (YApi style)
 */
import { prop, modelOptions, index } from '@typegoose/typegoose';
import { Types, Schema } from 'mongoose';

@index({ uid: 1 })
@index({ type: 1 })
@index({ addTime: -1 })
@modelOptions({
  schemaOptions: {
    collection: 'logs',
    timestamps: { createdAt: 'addTime', updatedAt: 'upTime' },
  },
  options: {
    allowMixed: 0,
  },
})
export class LogClass {
  @prop({ required: true, type: () => Types.ObjectId, ref: 'UserClass' })
  uid!: Types.ObjectId;

  @prop({
    required: true,
    enum: ['user', 'group', 'project', 'interface', 'schema', 'test'],
  })
  type!: string;

  @prop({ required: true, trim: true })
  content!: string;

  @prop({ type: Schema.Types.Mixed, default: {} })
  data!: Record<string, unknown>;

  @prop({ default: 0 })
  addTime!: number;

  @prop({ default: 0 })
  upTime!: number;
}
