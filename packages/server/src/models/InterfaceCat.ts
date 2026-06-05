import { prop, modelOptions, Severity, plugin } from '@typegoose/typegoose';
import { autoIncrementPlugin } from '../utils/auto-increment';

/**
 * InterfaceCat (鎺ュ彛鍒嗙被)
 * 瀵归綈 YApi server/models/interfaceCat.js
 *
 * 璇存槑锛歘id 浣跨敤鑷 Number锛堝榻?YApi锛? */
@plugin(autoIncrementPlugin, {
  model: 'interface_cat',
  field: '_id',
  startAt: 11,
  incrementBy: 1,
})
@modelOptions({
  schemaOptions: {
    collection: 'interface_cat',
    timestamps: false,
    _id: false,
  },
})
export class InterfaceCatClass {
  @prop({ required: true, type: () => Number })
  public _id!: number;

  @prop({ required: true, type: () => String })
  public name!: string;

  @prop({ required: true, type: () => Number })
  public uid!: number;

  @prop({ required: true, type: () => Number })
  public project_id!: number;

  @prop({ type: () => String, default: '' })
  public desc?: string;

  @prop({ type: () => Number })
  public add_time?: number;

  @prop({ type: () => Number })
  public up_time?: number;

  @prop({ type: () => Number, default: 0 })
  public index?: number;
}

export const InterfaceCatModelName = 'InterfaceCat';
