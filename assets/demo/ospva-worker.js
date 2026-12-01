'use strict';
let engine;
async function boot() {
  try {
    importScripts('ospva-engine.js');
    engine = await createOSPVA({locateFile: file => new URL(file, self.location.href).href});
    postMessage({type: 'ready'});
  } catch (error) {
    postMessage({type: 'load-error', message: '规划引擎加载失败，请刷新页面后重试。'});
  }
}
onmessage = event => {
  const {id, values} = event.data;
  if (!engine || !Array.isArray(values) || values.length !== 9 || !values.every(Number.isFinite)) {
    postMessage({type:'error', id, message:'请输入完整的有限数值。'}); return;
  }
  try {
    const count=engine._ospva_plan(...values);
    if (count < 0) {
      const detail=engine.UTF8ToString(engine._ospva_error());
      postMessage({type:'error', id, message:count===-1 ? '输入状态或约束无效，请检查起终速度、加速度是否位于限幅内。' : '当前输入未得到通过终点及约束校验的可行轨迹，请调整状态或约束。', detail});
      return;
    }
    const data=engine.HEAPF64.slice(engine._ospva_data()/8, engine._ospva_data()/8+4+count*5);
    postMessage({type:'result', id, count, data}, [data.buffer]);
  } catch (error) {
    postMessage({type:'error', id, message:'本次规划未完成，请调整输入后重试。'});
  }
};
boot();
