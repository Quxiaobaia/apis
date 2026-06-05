/**
 * TestCase model - YApi-style test case for interface testing
 */
import { prop, modelOptions, index } from '@typegoose/typegoose';
import { Types, Schema } from 'mongoose';

export class TestCaseQueryItem {
  @prop({ required: true, default: '' })
  name!: string;

  @prop({ default: '' })
  value!: string;

  @prop({ default: true })
  enable!: boolean;
}

export class TestCaseHeaderItem {
  @prop({ required: true, default: '' })
  name!: string;

  @prop({ default: '' })
  value!: string;
}

export class TestCaseFormItem {
  @prop({ required: true, default: '' })
  name!: string;

  @prop({ default: '' })
  value!: string;

  @prop({ default: true })
  enable!: boolean;
}

export class TestCasePathParamItem {
  @prop({ required: true, default: '' })
  name!: string;

  @prop({ default: '' })
  value!: string;
}

@index({ colId: 1 })
@index({ projectId: 1 })
@index({ interfaceId: 1 })
@modelOptions({
  schemaOptions: {
    collection: 'test_cases',
    timestamps: true,
  },
  options: {
    allowMixed: 0,
  },
})
export class TestCaseClass {
  @prop({ required: true, trim: true, maxlength: 200 })
  casename!: string;

  @prop({ required: true, type: () => Types.ObjectId, ref: 'UserClass' })
  uid!: Types.ObjectId;

  @prop({ default: 'default', trim: true })
  colId!: string;

  @prop({ required: true, type: () => Types.ObjectId, ref: 'ProjectClass' })
  projectId!: Types.ObjectId;

  @prop({ required: true, type: () => Types.ObjectId, ref: 'ApiEndpointClass' })
  interfaceId!: Types.ObjectId;

  @prop({ default: 0 })
  index!: number;

  @prop({ default: '' })
  caseEnv!: string;

  // Request params
  @prop({ type: () => [TestCaseQueryItem], default: [] })
  reqQuery!: TestCaseQueryItem[];

  @prop({ type: () => [TestCaseHeaderItem], default: [] })
  reqHeaders!: TestCaseHeaderItem[];

  @prop({ type: () => [TestCasePathParamItem], default: [] })
  reqParams!: TestCasePathParamItem[];

  @prop({ type: () => [TestCaseFormItem], default: [] })
  reqBodyForm!: TestCaseFormItem[];

  @prop({ default: '' })
  reqBodyOther!: string;

  // Test result
  @prop({ default: '' })
  testResBody!: string;

  @prop({ type: Schema.Types.Mixed, default: {} })
  testResHeader!: Record<string, unknown>;

  @prop({
    enum: ['ok', 'invalid', 'error', ''],
    default: '',
  })
  testStatus!: string;

  // Test script
  @prop({ default: false })
  enableScript!: boolean;

  @prop({ default: '' })
  testScript!: string;

  // Mock verify
  @prop({ default: false })
  mockVerify!: boolean;
}
