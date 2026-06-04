/**
 * User model using Typegoose
 */
import { prop, modelOptions, index, pre } from '@typegoose/typegoose';
import { Types } from 'mongoose';

export class EditorSettings {
  @prop({ default: 14 })
  fontSize!: number;

  @prop({ default: 2 })
  tabSize!: number;

  @prop({ default: 'default' })
  keyMap!: 'default' | 'vim';
}

export class UserSettings {
  @prop({ default: 'system' })
  theme!: 'light' | 'dark' | 'system';

  @prop({ type: () => Types.ObjectId })
  defaultProject?: Types.ObjectId;

  @prop({ _id: false })
  editorSettings?: EditorSettings;
}

@index({ username: 1 })
@modelOptions({
  schemaOptions: {
    collection: 'users',
    timestamps: true,
    toJSON: {
      transform: (_doc, ret) => {
        delete ret.password;
        delete ret.__v;
        return ret;
      },
    },
  },
  options: {
    allowMixed: 0,
  },
})
@pre<UserClass>('save', function () {
  if (this.isModified('email')) {
    this.email = this.email.toLowerCase();
  }
})
export class UserClass {
  @prop({ required: true, unique: true, lowercase: true, trim: true })
  email!: string;

  @prop({ required: true })
  password!: string;

  @prop({ required: true, trim: true, minlength: 2, maxlength: 50 })
  username!: string;

  @prop()
  avatar?: string;

  @prop({ default: 'zh-CN' })
  locale!: string;

  @prop({ type: () => [Types.ObjectId], ref: 'UserClass', default: [] })
  teams!: Types.Array<Types.ObjectId>;

  @prop({ default: false })
  isVerified!: boolean;

  @prop()
  lastLoginAt?: Date;

  @prop({ _id: false })
  settings?: UserSettings;
}
