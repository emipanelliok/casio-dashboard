
module.exports = async function(req,res) {
  const coords='latitude=33.1592&longitude=129.7228';

  const url='https://api.open-meteo.com/v1/forecast?'+coords+
    '&current=temperature_2m,relative_humidity_2m,apparent_temperature,is_day,weather_code,wind_speed_10m,wind_direction_10m'+
    '&hourly=temperature_2m,weather_code,precipitation_probability,is_day,uv_index'+
    '&daily=weather_code,temperature_2m_max,temperature_2m_min,sunrise,sunset,precipitation_probability_max'+
    '&temperature_unit=fahrenheit'+
    '&wind_speed_unit=mph'+
    '&timezone=Asia%2FTokyo'+
    '&forecast_days=7';

  const air='https://air-quality-api.open-meteo.com/v1/air-quality?'+coords+
    '&current=us_aqi&timezone=Asia%2FTokyo';

  async function get(url){
    const r=await fetch(url,{
      signal:AbortSignal.timeout(8000)
    });

    if(!r.ok)throw Error('Provider unavailable');

    return r.json();
  }

  try {
    const [data,quality]=await Promise.all([
      get(url),
      get(air).catch(()=>null)
    ]);

    const key=data.current.time.slice(0,13)+':00';
    const i=data.hourly.time.indexOf(key);

    data.extra={
      uv:i>=0?data.hourly.uv_index[i]:null,
      aqi:quality&&quality.current?
        quality.current.us_aqi:null
    };

    res.setHeader(
      'Cache-Control',
      's-maxage=300, stale-while-revalidate=600'
    );

    res.status(200).json(data);

  }catch(e){
    res.status(502).json({
      error:'Weather unavailable'
    });
  }
};
