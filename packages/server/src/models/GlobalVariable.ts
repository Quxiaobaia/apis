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

  @prop({ type: String, required: true, trim: true  })
  key!: string;

  @prop({ type: String, required: true, default: ''  })
  value!: string;

  @prop({ type: String, default: ''  })
  description!: string;

  @prop({ type: Boolean, default: false  })
  isSecret!: boolean;

  @prop({ type: Number, default: 0  })
  sort!: number;
}
