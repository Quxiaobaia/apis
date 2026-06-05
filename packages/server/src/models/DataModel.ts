/**
 * DataModel - 数据模型（YApi 风格的 Schema 定义）
 */
import { prop, getModelForClass, Ref } from '@typegoose/typegoose';
import { Schema } from 'mongoose';
import type { IUser } from './User';

export class DataModelClass {
  @prop({ ref: () => 'ProjectClass', required: true })
  public project!: Ref<any>;

  @prop({ ref: () => 'UserClass' })
  public uid!: Ref<IUser>;

  @prop({ type: String, required: true })
  public title!: string;

  @prop({ type: String, default: '' })
  public desc!: string;

  @prop({ type: Object, default: {} })
  public schema!: Record<string, any>;

  @prop({ type: Number, default: () => Date.now() })
  public add_time!: number;

  @prop({ type: Number, default: () => Date.now() })
  public up_time!: number;

  @prop({ type: Boolean, default: false })
  public is_deleted!: boolean;
}
