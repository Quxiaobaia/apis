import { prop, modelOptions, Severity, index, plugin } from '@typegoose/typegoose';
import { autoIncrementPlugin } from '../utils/auto-increment';

/**
 * CaseReqParam (娴嬭瘯鐢ㄤ緥璇锋眰鍙傛暟)
 * 瀵归綈 YApi interface_case.js req_params 鍏冪礌
 */
export class CaseReqParam {
  @prop({ required: true, type: () => String, default: '' })
  public name!: string;

  @prop({ type: () => String, default: '' })
  public value!: string;
}

/**
 * CaseReqHeader (娴嬭瘯鐢ㄤ緥璇锋眰澶?
 * 瀵归綈 YApi interface_case.js req_headers 鍏冪礌
 */
export class CaseReqHeader {
  @prop({ required: true, type: () => String, default: '' })
  public name!: string;

  @prop({ type: () => String, default: '' })
  public value!: string;
}

/**
 * CaseReqQuery (娴嬭瘯鐢ㄤ緥鏌ヨ鍙傛暟)
 * 瀵归綈 YApi interface_case.js req_query 鍏冪礌
 */
export class CaseReqQuery {
  @prop({ required: true, type: () => String, default: '' })
  public name!: string;

  @prop({ type: () => String, default: '' })
  public value!: string;

  @prop({ type: () => Boolean, default: true })
  public enable?: boolean;
}

/**
 * CaseReqBodyFormItem (娴嬭瘯鐢ㄤ緥琛ㄥ崟鍙傛暟)
 * 瀵归綈 YApi interface_case.js req_body_form 鍏冪礌
 */
export class CaseReqBodyFormItem {
  @prop({ required: true, type: () => String, default: '' })
  public name!: string;

  @prop({ type: () => String, default: '' })
  public value!: string;

  @prop({ type: () => Boolean, default: true })
  public enable?: boolean;
}

/**
 * InterfaceCase (娴嬭瘯鐢ㄤ緥妯″瀷)
 * 100% 瀵归綈 YApi server/models/interfaceCase.js
 *
 * 璇存槑锛? * - _id 浣跨敤鑷 Number锛堝榻?YApi锛? * - casename: 鐢ㄤ緥鍚嶇О锛圷Api 鐢?casename锛屼笉鏄?name锛? * - col_id: 鎵€灞炴祴璇曢泦鍚?ID
 * - interface_id: 琚祴鎺ュ彛 ID
 * - case_env: 鐜鍙橀噺閰嶇疆锛圝SON 瀛楃涓诧級
 * - req_params / req_headers / req_query / req_body_form: 璇锋眰鍙傛暟锛堣鐩栨帴鍙ｇ殑榛樿鍙傛暟锛? * - req_body_other: 鍘熷璇锋眰浣擄紙瑕嗙洊鎺ュ彛鐨?req_body_other锛? * - test_res_body: 娴嬭瘯鍝嶅簲浣擄紙瀛樺偍娴嬭瘯缁撴灉锛? * - test_status: 娴嬭瘯鐘舵€?'ok' | 'invalid' | 'error' | ''
 * - test_res_header: 娴嬭瘯鍝嶅簲澶达紙Mixed 绫诲瀷锛? * - mock_verify: 鏄惁寮€鍚?Mock 鏍￠獙
 * - enable_script / test_script: 娴嬭瘯鑴氭湰閰嶇疆
 */
@plugin(autoIncrementPlugin, {
  model: 'interface_case',
  field: '_id',
  startAt: 11,
  incrementBy: 1,
})
@index({ col_id: 1 })
@index({ interface_id: 1 })
@modelOptions({
  schemaOptions: {
    collection: 'interface_case',
    timestamps: false,
    _id: false,
  },
  options: { allowMixed: 0 },
})
export class InterfaceCaseClass {
  @prop({ required: true, type: () => Number })
  public _id!: number;

  @prop({ required: true, type: () => String, trim: true })
  public casename!: string;

  @prop({ required: true, type: () => Number })
  public uid!: number;

  @prop({ required: true, type: () => Number })
  public col_id!: number;

  @prop({ required: true, type: () => Number })
  public project_id!: number;

  @prop({ required: true, type: () => Number })
  public interface_id!: number;

  @prop({ type: () => Number, default: 0 })
  public index?: number;

  @prop({ type: () => Number })
  public add_time?: number;

  @prop({ type: () => Number })
  public up_time?: number;

  @prop({ type: () => String, default: '' })
  public case_env?: string;

  @prop({ type: () => [CaseReqParam], default: [] })
  public req_params?: CaseReqParam[];

  @prop({ type: () => [CaseReqHeader], default: [] })
  public req_headers?: CaseReqHeader[];

  @prop({ type: () => [CaseReqQuery], default: [] })
  public req_query?: CaseReqQuery[];

  @prop({ type: () => [CaseReqBodyFormItem], default: [] })
  public req_body_form?: CaseReqBodyFormItem[];

  @prop({ type: () => String, default: '' })
  public req_body_other?: string;

  @prop({ type: () => String, default: '' })
  public test_res_body?: string;

  @prop({
    enum: ['ok', 'invalid', 'error', ''],
    default: '',
    type: () => String,
  })
  public test_status?: string;

  @prop({ type: () => String, default: null })
  public test_res_header?: string | null; // YApi 鐢?Mixed锛屽瓨 JSON 瀛楃涓?
  @prop({ type: () => Boolean, default: false })
  public mock_verify?: boolean;

  @prop({ type: () => Boolean, default: false })
  public enable_script?: boolean;

  @prop({ type: () => String, default: '' })
  public test_script?: string;
}

export const InterfaceCaseModelName = 'InterfaceCase';
