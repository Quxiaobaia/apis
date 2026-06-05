/**
 * TestSuite model - YApi-style test collection (interface_col)
 */
import { prop, modelOptions, index } from '@typegoose/typegoose';
import { Types, Schema } from 'mongoose';

export class CheckResponseField {
  @prop({ required: true, default: 'code' })
  name!: string;

  @prop({ required: true, default: '0' })
  value!: string;

  @prop({ default: false })
  enable!: boolean;
}

export class CheckScript {
  @prop({ default: '' })
  content!: string;

  @prop({ default: false })
  enable!: boolean;
}

@index({ projectId: 1 })
@modelOptions({
  schemaOptions: {
    collection: 'test_suites',
    timestamps: true,
  },
  options: {
    allowMixed: 0,
  },
})
export class TestSuiteClass {
  @prop({ required: true, trim: true, maxlength: 200 })
  name!: string;

  @prop({ trim: true, maxlength: 1000 })
  desc!: string;

  @prop({ required: true, type: () => Types.ObjectId, ref: 'UserClass' })
  uid!: Types.ObjectId;

  @prop({ required: true, type: () => Types.ObjectId, ref: 'ProjectClass' })
  projectId!: Types.ObjectId;

  @prop({ default: 0 })
  index!: number;

  // Test report (stored as JSON string, YApi style)
  @prop({ default: '{}' })
  testReport!: string;

  // Test assertions config (YApi style)
  @prop({ default: false })
  checkHttpCodeIs200!: boolean;

  @prop({ default: false })
  checkResponseSchema!: boolean;

  @prop({ _id: false, type: () => CheckResponseField })
  checkResponseField!: CheckResponseField;

  @prop({ _id: false, type: () => CheckScript })
  checkScript!: CheckScript;

  // Test result summary
  @prop({ type: Schema.Types.Mixed, default: {} })
  lastRunResult?: {
    total: number;
    passed: number;
    failed: number;
    duration: number;
    runAt: Date;
  };
}
