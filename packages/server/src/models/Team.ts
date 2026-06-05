/**
 * Team model using Typegoose
 */
import { prop, modelOptions, index, post } from '@typegoose/typegoose';
import { Types } from 'mongoose';

export class TeamMember {
  @prop({ required: true, type: () => Types.ObjectId, ref: 'UserClass' })
  user!: Types.ObjectId;

  @prop({
    type: String,
    required: true,
    enum: ['owner', 'admin', 'member', 'guest'],
    default: 'member',
  })
  role!: 'owner' | 'admin' | 'member' | 'guest';

  @prop({ type: Date, default: () => new Date() })
  joinedAt!: Date;
}

export class CustomField {
  @prop({ type: String, default: '' })
  name!: string;

  @prop({ type: Boolean, default: false })
  enable!: boolean;
}

@index({ owner: 1 })
@index({ 'members.user': 1 })
@modelOptions({
  schemaOptions: {
    collection: 'teams',
    timestamps: true,
  },
  options: {
    allowMixed: 0,
  },
})
@post('save', function (doc: TeamClass) {
  // Sync memberCount only if stale, avoid re-entrant save
  if (doc.members && doc.memberCount !== doc.members.length) {
    doc.memberCount = doc.members.length;
    // Use updateOne to avoid triggering save hook again
    (doc.constructor as any).updateOne({ _id: (doc as any)._id }, { memberCount: doc.members.length });
  }
})
export class TeamClass {
  @prop({ required: true, type: String, trim: true, minlength: 1, maxlength: 100 })
  name!: string;

  @prop({ type: String, trim: true, maxlength: 500 })
  description?: string;

  @prop({ type: String })
  icon?: string;

  @prop({ required: true, type: () => Types.ObjectId, ref: 'UserClass' })
  owner!: Types.ObjectId;

  @prop({ type: () => [TeamMember], default: [] })
  members!: Types.Array<TeamMember>;

  @prop({ type: Number, default: 0 })
  memberCount!: number;

  @prop({ type: Boolean, default: true })
  isActive!: boolean;

  // ---- YApi complementary fields ----
  @prop({ type: () => CustomField, default: null })
  customField1?: CustomField | null;
}
